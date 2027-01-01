// ライバルの輪。ライバルも6体を輪に通し、前の3体だけが戦う。うしろの3体は、傷をいやし、わざの光をためる
// 回す前には合図（turn）があり、入れかわった すぐあとは「すき」。足の止まった相手が前にいると、輪は まわせない
import { UNITS } from './data.js';

export const SIGN = 1.5, OPEN = 2.0, FULL = 100;              // 回す合図の秒数・入れかわりの すきの秒数・わざの光の満ちる量
const SEATS = { 1: [1], 2: [1, 4], 3: [1, 3, 5], 4: [0, 1, 3, 5], 5: [0, 1, 2, 3, 5], 6: [0, 1, 2, 3, 4, 5] };   // 6体に足りない時の、すわる所
// 回し方のくせ。every: 回すまでの秒数 / wit: 読みの深さ（0=なんとなく 1=傷ついた子を下げる 2=わざのたまった子を前へ）/ charge: わざの光のたまる早さ
export const STYLE = {
  first: { every: 9, wit: 0.3, charge: 0.8, say: '輪の前に出た妖だけが、戦う。うしろにいる妖は、傷をいやす！' },
  brave: { every: 8, wit: 1, charge: 0.9, say: '傷ついた妖を、うしろへ下げてくるぞ。下げる前に、たおそう！' },
  keen: { every: 7, wit: 1.5, charge: 1, say: '輪のうしろで光る妖は、前に来ると大技を出すぞ！' },
  rush: { every: 4.2, wit: 0.2, charge: 1.15, say: 'あせって、輪を まわしすぎている。入れかわりの すきを、ねらえ！' },
  deep: { every: 6.4, wit: 2, charge: 1.1, say: 'こちらの わざの光を、読んでいる。たて役を前へ出してくるぞ！' },
};
export const roleOf = (f) => UNITS[f.f.of || f.id]?.role || 'attack';

export class Circle {
  constructor(b, { name, style = 'keen' }) {
    Object.assign(this, { b, name, style, k: STYLE[style], rot: 0, turn: null, since: 0, tired: 0 }); const seats = SEATS[b.foes.length];
    b.foes.forEach((f, i) => { f.seat = seats[i]; f.light = 20 + 13 * (i % 4); f.fresh = 0; }); this.next = this.k.every; this.mark();
  }
  slot(f, rot = this.rot) { return (((f.seat + rot) % 6) + 6) % 6; }
  get live() { return this.b.foes.filter((f) => f.hp > 0); }
  get front() { return this.live.filter((f) => !f.rear); }
  mark() { for (const f of this.b.foes) { const was = f.rear; f.rear = this.slot(f) > 2; if (was && !f.rear && f.hp > 0) { f.fresh = OPEN; f.caught = false; f.act = Math.max(f.act, 1.1); } } }
  // いま ねらえる相手に合わせる
  retarget() { const b = this.b, f = b.foes[b.target]; if (f?.hp > 0 && !f.rear) return; const t = [...this.front].sort((p, q) => p.hp / p.max - q.hp / q.max)[0]; if (t) { b.target = t.i; b.push('aim', { i: t.i }); } }
  hot(f) { return f.light >= FULL && !this.turn && f.fresh <= OPEN - 0.9; }
  // かばう: たて役が前にいると、ほかの2体への ふつうの攻撃が弱まる。わざは通る
  cover(f) { return this.front.find((x) => x !== f && roleOf(x) === 'guard' && !(x.stun > 0)); }
  value(rot) {
    const w = this.k.wit, ready = this.b.allies.filter((a) => this.b.can(a.i)).length, set = this.live.filter((f) => this.slot(f, rot) < 3); if (!set.length) return -9;
    return set.reduce((v, f) => v + 0.5 + w * (f.hp / f.max) * 0.7 + (w > 1.2 && f.light >= 85 ? 0.8 : 0) + (w > 1.8 && roleOf(f) === 'guard' ? 0.3 + 0.4 * ready : 0), 0);
  }
  choose(must) {                                               // つぎに、どちらへ いくつ回すか
    const l = [1, -1, 2, -2, 3].map((n) => [n, this.value(this.rot + n) - Math.abs(n) * 0.16 + this.b.rnd() * (this.k.wit > 1 ? 0.25 : 1.1)]).filter(([, v]) => v > -5).sort((p, q) => q[1] - p[1])[0];
    return l && (must || this.live.length > 1) ? l[0] : 0;
  }
  tick(dt) {
    const b = this.b; this.since += dt;
    for (const f of this.live) {
      f.fresh = Math.max(0, f.fresh - dt); f.light = Math.min(FULL, f.light + dt * (f.rear ? 6.2 : 2.6) * this.k.charge * (f.stun > 0 ? 0 : 1));
      if (f.rear && !b.co && f.hp < f.max * 0.6) f.hp = Math.min(f.max * 0.6, f.hp + f.max * 0.016 * dt);   // ふたりの時は、体力を分け合うので、いやさない
    }
    if (!this.front.length) { const n = this.choose(true); if (n) { if (!this.turn) this.start(n, 0.7); } }
    if (this.turn) {
      if (this.front.some((f) => f.stun > 0)) { this.turn = null; this.next = 3.2; b.push('stuckring', { text: `足が止まって、${this.name}の輪が まわらない！` }); return; }
      if ((this.turn.t -= dt) <= 0) { const { n } = this.turn; this.turn = null; this.rot += n; this.since = 0; this.next = this.k.every * (0.85 + b.rnd() * 0.3); this.mark(); b.push('spin', { n }); this.retarget(); }
      return;
    }
    if (b.foes.some((f) => f.wind) || this.live.length < 2) return;
    this.next -= dt; const hurt = this.k.wit >= 1 && this.since > 3.4 && this.front.some((f) => f.hp < f.max * 0.34) && this.live.some((f) => f.rear && f.hp > f.max * 0.5); if (hurt) this.next = Math.min(this.next, 0.5);
    if (this.next <= 0 && !this.front.some((f) => f.stun > 0)) { const n = this.choose(); if (n) this.start(n); else this.next = 2; }
  }
  start(n, t = SIGN) { this.turn = { n, t, max: t }; this.b.push('turning', { n }); }
  // 前で手番がきた時の、役ごとの動き。攻撃のかわりに動いたら true
  act(f) {
    const b = this.b, role = roleOf(f);
    if (role === 'heal') { const w = this.front.filter((x) => x.hp < x.max * 0.7).sort((p, q) => p.hp / p.max - q.hp / q.max)[0]; if (w && !b.co && b.rnd() < 0.4) { const v = Math.min(w.max - w.hp, w.max * 0.07); w.hp += v; b.push('fheal', { f: f.i, to: w.i, v: Math.round(v) }); return true; } }
    if (role === 'cheer' && b.rnd() < 0.3) { for (const x of this.front) if (x !== f) x.light = Math.min(FULL, x.light + 16); b.push('fcheer', { f: f.i }); return true; }
    return false;
  }
}
