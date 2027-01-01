// ふたりで遊ぶ時の決まり。どちらのスマホも自分の世界を動かし、位置・妖・戦いだけを伝え合う。セーブには何も書かない。
// 届いた物は信用せず、かならず check を通す。画面は持たない（テストからも使う）
import { FOES, kind, SPAWNS, UNITS } from './data.js';
import { GRADES } from './honki.js';
import { STYLE } from './circle.js';
import { checkVs } from './versus.js';
export const CALLS = ['こっち！', 'まって！', 'いくよ！', 'ありがとう！', 'たすけて！', 'やったね！'];
const num = (v, a, b) => (Number.isFinite(v) && v >= a && v <= b ? v : null), int = (v, a, b) => (Number.isInteger(v) && v >= a && v <= b ? v : null), r2 = (v) => Math.round(v * 100) / 100;
const list = (v, n, f) => { if (!Array.isArray(v) || v.length > n) return null; const o = v.map(f); return o.includes(null) ? null : o; }, FAR = 9900, HP = 1e7;
const THEMES = /^[a-z_]{1,16}$/;
const FMAX = 16;                                                // ひとつの戦いに出る相手の数（あとから来る仲間もふくむ）
const four = (v) => { const l = Array.isArray(v) && v.length === 4 ? list(v, 4, (n) => num(n, 0, HP)) : null; return l; };   // 部位の傷（左の羽・頭・右の羽・お腹）
// 形と範囲がおかしい物は null
export function check(m) {
  if (!m || typeof m !== 'object') return null; const pos = () => { const x = num(m.x, -FAR, FAR), z = num(m.z, -FAR, FAR); return x === null || z === null ? null : { x, z }; }, id = typeof m.id === 'string' && m.id.length < 24 ? m.id : null;
  if (m.k === 'p') { const p = pos(), r = num(m.r, -100, 100); return p && r !== null ? { k: 'p', ...p, r, a: int(m.a, 0, 2) ?? 0, m: int(m.m, 0, 2) ?? 0 } : null; }
  if (m.k === 'w') { const f = list(m.f, SPAWNS.length, (q) => (Array.isArray(q) && int(q[0], 0, SPAWNS.length - 1) !== null && num(q[1], -FAR, FAR) !== null && num(q[2], -FAR, FAR) !== null && num(q[3], -100, 100) !== null ? [q[0], q[1], q[2], q[3], int(q[4], 0, 15) ?? 0] : null)); return f && { k: 'w', f }; }
  if (m.k === 'c') { const t = num(m.t, 0, 1e5); return t === null ? null : { k: 'c', t }; }
  if (m.k === 'arm') { const v = int(m.v, 0, 3); return v === null ? null : { k: 'arm', v }; }
  if (m.k === 'e') { const n = int(m.n, 0, CALLS.length - 1); return n === null ? null : { k: 'e', n }; }
  if (m.k === 'f') {
    const p = pos(), foes = list(m.foes, 6, (q) => (typeof q === 'string' && Object.hasOwn(FOES, q) ? q : null)), i = int(m.i, -1, SPAWNS.length - 1), lv = m.lv === null ? null : int(m.lv, 1, 99), team = int(m.team, 0, 99);
    if (!p || !id || !foes?.length || i === null || (m.lv !== null && lv === null) || team === null || !Object.hasOwn(FOES, m.kind) || !Object.hasOwn(GRADES, m.grade) || !THEMES.test(m.theme) || !THEMES.test(m.song)) return null;
    if (i >= 0 && (SPAWNS[i].kind !== m.kind || SPAWNS[i].foes.join() !== foes.join())) return null; return { k: 'f', id, i, ...p, foes, lv, team, kind: m.kind, grade: m.grade, theme: m.theme, song: m.song, ...(Object.hasOwn(STYLE, m.st || '') ? { st: m.st } : {}), ...(Array.isArray(m.tough) && m.tough.length === 2 && m.tough.every((v) => num(v, 0.1, 20) !== null) ? { tough: [...m.tough] } : {}) };
  }
  if (m.k === 'j') return id && { k: 'j', id };
  if (m.k === 's') { const max = list(m.max, FMAX, (v) => num(v, 1, HP)), hp = list(m.hp, FMAX, (v) => num(v, 0, HP)); const p = four(m.p), w = Array.isArray(m.w) ? list(m.w, FMAX, (v) => int(v, 0, 1)) : null; return id && max && hp && max.length === hp.length ? { k: 's', id, max, hp, ...(p ? { p } : {}), ...(w?.length === max.length ? { w } : {}) } : null; }
  if (m.k === 'd') { const d = list(m.d, FMAX, (v) => num(v, 0, HP)), u = list(m.u, 3, (q) => (q === 0 ? 0 : Array.isArray(q) && Object.hasOwn(UNITS, q[0]) ? [q[0], int(q[1], 0, 2) ?? 0, num(q[2], 0, 1) ?? 0, num(q[3], 0, 1) ?? 0] : null)); const p = four(m.p); return id && d && u ? { k: 'd', id, d, u, b: !!m.b, ...(p ? { p } : {}) } : null; }
  if (m.k === 'z') return id && Object.hasOwn(UNITS, m.u) ? { k: 'z', id, u: m.u, form: int(m.form, 0, 2) ?? 0 } : null;
  if (typeof m.k === 'string' && m.k[0] === 'v') return checkVs(m);            // 対戦
  if (m.k === 'o') return id && ['win', 'lose', 'flee'].includes(m.r) ? { k: 'o', id, i: int(m.i, -1, SPAWNS.length - 1) ?? -1, r: m.r } : null;
  return null;
}

export class Coop {
  // api: { host, send(m), clock(), setClock(t), arm(), setArm(v), foes, onFight(F), onOver(F), onCall(n), onJoined(), onLeft(name) }
  constructor(api) { this.api = api; this.t = 0; this.next = { p: 0, w: 0, c: 0, d: 0 }; this.p = null; this.last = ''; this.away = false; this.F = null; this.b = null; this.my = null; this.units = []; this.n = 0; if (api.host) { this.sendArm(); } }
  get name() { return this.api.name; }
  get host() { return this.api.host; }
  sendArm() { this.api.send({ k: 'arm', v: this.api.arm() }); }
  // その妖を、どちらのスマホが動かすか。近い方。同じくらいなら部屋の主
  mine(f, me) { if (!this.p || this.away || this.p.m) return true; const a = Math.hypot(f.p.x - me.x, f.p.z - me.z), b = Math.hypot(f.p.x - this.p.x, f.p.z - this.p.z); return Math.abs(a - b) < 0.6 ? this.host : a < b; }
  // me: { x, z, r, a, m }  a: 0=立つ 1=歩く 2=走る  m: 0=歩いている 1=手がはなせない 2=戦っている
  tick(dt, me, busy) {
    this.t += dt; const { api, next: n, t } = this;
    if (t >= n.p && !busy) { const q = { k: 'p', x: r2(me.x), z: r2(me.z), r: r2(me.r), a: me.a, m: me.m }, s = JSON.stringify(q); if (s !== this.last || t >= n.p + 1) { this.last = s; api.send(q); n.p = t + 0.09; } }
    if (t >= n.w && !busy && !me.m) { n.w = t + 0.2; const f = []; api.foes.list.forEach((q, i) => { if (q.dead > 0 || !q.y.obj.visible || q.busy || !this.mine(q, me)) return; f.push([i, r2(q.p.x), r2(q.p.z), r2(Math.atan2(Math.sin(q.rot), Math.cos(q.rot))), (q.alert ? 1 : 0) | (q.nap ? 2 : 0) | (q.y.move > 0.7 ? 4 : 0) | (q.y.move > 0 ? 8 : 0)]); }); if (f.length) api.send({ k: 'w', f }); }
    if (this.host && t >= n.c) { n.c = t + 5; api.send({ k: 'c', t: r2(api.clock()) }); }
    if (this.b?.co && t >= n.d) { n.d = t + 0.2; this.report(); }
    for (const f of api.foes.list) if (f.net && t - f.net.t > 1.2) f.net = null;
  }
  report() { const b = this.b; this.api.send({ k: 'd', id: this.my.id, d: b.mine, ...(b.foes[0].dealt ? { p: b.foes[0].dealt } : {}), u: b.front.map((a) => (a.empty ? 0 : [kind(a.id), a.form || 0, r2(a.hp / a.max), r2(a.gauge / 100)])), b: b.bench }); }
  // ---- 戦いの、はじめと終わり
  began(b, info) { this.b = b; this.units = []; if (info.id) { this.my = info; return; } this.my = { ...info, id: `${this.host ? 'h' : 'g'}${Date.now().toString(36)}${this.n++}` }; this.api.send({ k: 'f', ...this.my }); }
  ended(r) { if (!this.my) return; const { id, i } = this.my; if (this.b?.co) this.report(); this.api.send({ k: 'o', id, i, r }); this.b = this.my = null; this.units = []; if (this.F?.id === id) this.F = null; }
  // 加勢する。敵のいまの体力が届くまで待つ。もう終わっていたら null
  ask(F) { return new Promise((r) => { this.wait = { id: F.id, r }; this.api.send({ k: 'j', id: F.id }); setTimeout(() => this.reply(F.id, null), 6000); }); }
  reply(id, v) { if (this.wait && this.wait.id === id) { const { r } = this.wait; this.wait = null; r(v); } }
  waza(a) { if (this.b?.co) this.api.send({ k: 'z', id: this.my.id, u: kind(a.id), form: a.form || 0 }); }
  message(raw) {
    const m = check(raw); if (!m) return; if (m.k[0] === 'v') { this.api.duel?.message(m); return; } const { api } = this, same = this.my && m.id === this.my.id;
    if (m.k === 'p') { this.p = { x: m.x, z: m.z, r: m.r, a: m.a, m: m.m }; this.away = false; }
    else if (m.k === 'w') { for (const [i, x, z, rot, fl] of m.f) { const f = api.foes.list[i]; if (f.dead <= 0) f.net = { x, z, rot, alert: !!(fl & 1), nap: !!(fl & 2), sp: fl & 4 ? 4 : fl & 8 ? 1.3 : 0, t: this.t }; } }
    else if (m.k === 'c') { if (!this.host) api.setClock(m.t); }
    else if (m.k === 'arm') api.setArm(m.v);
    else if (m.k === 'e') api.onCall(m.n);
    else if (m.k === 'f') { this.free(); this.F = m; const f = api.foes.list[m.i]; if (f) f.busy = true; api.onFight(m); }
    else if (m.k === 'j') { const snap = same && !this.b.result && this.b.share(this.name); if (snap) { api.send({ k: 's', id: m.id, ...snap }); api.onJoined(); } else if (same && this.b.co) api.send({ k: 's', id: m.id, ...this.b.state() }); else api.send({ k: 'o', id: m.id, i: -1, r: 'flee' }); }
    else if (m.k === 's') this.reply(m.id, m);
    else if (m.k === 'd') { if (same && this.b.co && m.d.length === this.b.foes.length) { this.units = m.u; this.b.hear(m.d, m.b, m.p); } }
    else if (m.k === 'z') { if (same && this.b.co) { this.b.cheerUp(); api.onWaza(m); } }
    else if (m.k === 'o') {
      this.reply(m.id, null); if (this.F?.id === m.id) { const F = this.F; this.free(); if (m.r === 'win' && F.i >= 0 && !same) { const f = api.foes.list[F.i]; if (f.dead <= 0) api.foes.beaten(f); } api.onOver(F, m.r); }
      if (same && this.b.co) { if (m.r === 'win') this.b.won(); else { this.b.part(); this.units = []; api.onLeft(); } }
    }
  }
  free() { const f = this.F && this.api.foes.list[this.F.i]; if (f) f.busy = false; this.F = null; }
  // 通信が切れた。戦いは、ひとりでつづける
  drop() { this.away = true; this.reply(this.wait?.id, null); this.free(); for (const f of this.api.foes.list) f.net = null; if (this.b?.co) { this.b.part(); this.units = []; this.api.onLeft(); } }
  back() { this.last = ''; this.away = false; if (this.host) this.sendArm(); if (this.my && !this.b.co) this.api.send({ k: 'f', ...this.my }); }
}
