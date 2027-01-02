// はじめての戦い（れんしゅう）。1つずつ 時間を止めて 説明し、じっさいに押してもらう。battleview の tick から 毎フレーム呼ばれる
import { ITEMS } from './data.js';

export const BUDDY = 'dongurin', PRACTICE = { foes: ['kakiguma', 'kazekomori'], lv: 1, tough: [0.72, 0.6] };
// あたらしい日記だけが持つ しるし。0=まだ 1=おわった。むかしの日記には しるしがないので、れんしゅうは 出ない
export const pending = (s) => !!s.partner && s.lesson === 0;

const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };

/* 手順。say=説明  on=光らせる所（battle のボタンの id）  ok=押してよいもの  set=はじめの用意  done=できたか
   read: 読んで「つぎへ」で進む  run: 時間を動かして見せる秒数 */
export const STEPS = [
  { id: 'look', read: true, title: 'たたかいの はじまり！', say: () => '前の 3つの わくにいる仲間は、じぶんから こうげきするよ。' },
  { id: 'watch', run: 4.6, title: 'まずは 見てみよう', say: () => '仲間が かってに たたかってくれる！' },
  { id: 'turn', title: '輪を まわそう', on: ['turnL', 'turnR'], ok: ['turn'], say: (L) => `輪を 指でなぞるか、まん中の 矢じるしを押して、${L.mate.u.name}を うしろへ。`, done: (L) => !L.b.isFront(L.mate) },
  { id: 'rear', read: true, title: 'うしろは 休む所', say: () => 'うしろの子は きずが なおって、わざの光が はやく たまる。つかれたら 交代だ！' },
  { id: 'aim', title: 'ねらう相手を えらぼう', on: ['bAim'], ok: ['aim'], set: (L) => { L.t0 = L.b.foe.i; }, say: (L) => (L.v.aiming ? '上の画面で、もうひとりの相手に ふれよう。' : '「ねらう」を押してみよう。'), done: (L) => L.b.foe.i !== L.t0 },
  { id: 'waza', title: 'わざを 出そう！', ok: ['turn', 'waza'], on: (L) => (L.b.isFront(L.pal) ? ['bWaza'] : ['turnL', 'turnR']), set: (L) => { L.pal.gauge = 100; L.saw.delete('waza'); L.v.force = { waza: 'mash' }; }, say: (L) => (!L.b.isFront(L.pal) ? `${L.pal.u.name}の わざの光が たまった！ 輪をまわして、前へ 出そう。` : L.v.sel ? '光っている仲間に ふれよう。' : '「わざ」を押して、光っている仲間に ふれよう。'), quiz: 'たくさん 押すほど、つよくなる！', done: (L) => L.saw.has('waza') },
  { id: 'nice', run: 2.2, title: 'きまった！', say: () => 'わざは、前にいる時だけ 出せるよ。' },
  { id: 'item', title: 'きずを なおそう', on: ['bItem'], ok: ['item'], set: (L) => { L.pal.hp = Math.max(1, Math.round(L.pal.max * 0.4)); L.h0 = L.pal.hp; }, say: (L) => `${L.pal.u.name}が きずついた！「アイテム」の「${ITEMS.kizu.name}」を つかおう。`, done: (L) => L.pal.hp > L.h0 },
  { id: 'seal', title: 'ふういんを とこう', ok: ['turn', 'seal'], on: (L) => (L.b.isFront(L.pal) ? ['turnL', 'turnR'] : ['bSeal']), set: (L) => { if (!L.b.isFront(L.pal)) L.b.rotate(L.b.slotOf(L.pal.i) === 3 ? -1 : 1); L.b.seal(L.b.foe, L.pal); L.pal.soft = false; L.v.force = { seal: 'trace' }; }, say: (L) => (L.b.isFront(L.pal) ? `ふういんされると、わざが 出せない！ ${L.pal.u.name}を うしろへ まわそう。` : '「かいふう」を押そう。'), quiz: '印の道を、ゆびで なぞろう', done: (L) => !L.pal.curse },
  { id: 'big', read: true, title: '大技に 気をつけろ！', say: () => '相手が 大技を かまえると、赤い お知らせが 出る。印のついた子を、うしろへ まわすと よけられる！' },
  { id: 'dodge', title: '印の子を うしろへ！', ok: ['turn'], on: ['turnL', 'turnR'], set: (L) => { const b = L.b, f = b.foe; if (!b.isFront(L.pal)) b.rotate(b.slotOf(L.pal.i) === 3 ? -1 : 1); f.stun = 0; f.f.big = ['lock']; b.windUp(f); if (f.wind) f.wind.unit = L.pal.i; }, say: (L) => `${L.pal.u.name}が ねらわれている！ 輪を まわして、うしろへ！`, done: (L) => !L.b.isFront(L.pal) },
  { id: 'miss', run: 9, until: (L) => !L.b.foes.some((f) => f.wind), title: 'いいぞ！', say: () => 'これで 大技は あたらない！' },
  { id: 'free', read: true, title: 'さあ、しあげだ！', say: () => '輪をまわして、わざを出して、やっつけよう。「速さ」を押すと、2倍・3倍に なるよ。' },
];

export class Lesson {
  constructor(view, b, partner) {
    this.v = view; this.b = b; this.n = -1; this.saw = new Set(); this.pal = b.allies.find((a) => a.id === partner); this.mate = b.allies.find((a) => !a.empty && a !== this.pal); this.over = false;
    const push = b.push.bind(b); b.push = (t, d) => { this.saw.add(t); push(t, d); };
    b.gentle = true; for (const f of b.foes) { f.big = 1e9; f.f.curse = 0; }                  // れんしゅうの間は、だれも たおれない・大技も 来ない
    const c = this.box = el('div'); c.id = 'coach'; c.setAttribute('role', 'status'); this.tt = el('b'); this.tx = el('p'); this.go = el('button', 'main', 'つぎへ'); this.skip = el('button', 'skip', 'とばす'); this.skip.setAttribute('aria-label', 'れんしゅうを とばす'); this.num = el('small'); c.append(this.tt, this.tx, this.go, this.skip);
    this.go.onclick = () => { if (this.step?.read) this.next(); }; this.skip.onclick = () => this.end(); c.hidden = true; document.getElementById('top').append(c); document.body.classList.add('coached');
  }
  get step() { return STEPS[this.n]; }
  // 時間を止めているか。わざ・かいふうの操作の間だけは 動かす
  get halt() { return !this.over && (!this.step || (this.step.run === undefined && document.getElementById('quiz').hidden && !this.v.cine && !this.b.allies.some((a) => a.cast))); }
  // 押してよい所か
  bans(k) { if (this.over) return false; const s = this.step; return !s || !(s.ok || []).includes(k); }
  next() {
    this.n++; this.t = 0; const s = this.step; this.v.force = null; this.v.aimOff(); if (!s) return this.end();
    s.set?.(this); this.num.textContent = `${this.n + 1}／${STEPS.length}`; this.tt.replaceChildren(s.title, this.num); this.go.hidden = !s.read; this.box.hidden = false; this.box.classList.remove('pop'); void this.box.offsetWidth; this.box.classList.add('pop'); this.paint();
  }
  paint() {
    const s = this.step, quiz = !document.getElementById('quiz').hidden, t = quiz && s.quiz ? s.quiz : s.say(this); if (this.tx.textContent !== t) this.tx.textContent = t; const on = quiz || !document.getElementById('bag').hidden ? [] : typeof s.on === 'function' ? s.on(this) : s.on || [];
    for (const k of ['turnL', 'turnR', 'bAim', 'bWaza', 'bItem', 'bSeal']) document.getElementById(k).classList.toggle('here', on.includes(k));
  }
  tick(dt) {
    if (this.over) return; if (this.b.result) return this.end(); if (this.n < 0) { if (this.v.time > 2.2) this.next(); return; } this.t += dt; const s = this.step; this.paint();
    if (s.run !== undefined ? this.t > s.run || (this.t > 1.2 && s.until?.(this)) : s.done && this.t > 0.35 && s.done(this) && document.getElementById('quiz').hidden) { if (s.done) this.v.cheerOn(); this.next(); }
  }
  // さいごは じゆうに たたかう。相手は すこし つかれている
  end() {
    if (this.over) return; this.over = true; const b = this.b; b.gentle = 'us'; if (this.pal.curse) { this.pal.curse = false; b.push('clean', { a: this.pal.i }); } for (const f of b.foes) { f.wind = null; f.big = 14; f.hp = Math.max(1, Math.min(f.hp, Math.round(f.max * 0.45))); }
    this.v.force = null; this.close();
  }
  close() { this.over = true; this.box.remove(); document.body.classList.remove('coached'); for (const e of document.querySelectorAll('.here')) e.classList.remove('here'); }
}
