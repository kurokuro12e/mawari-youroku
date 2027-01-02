// つながっている ふたりの対戦。おたがいの6体を輪に通し、前の3体だけで戦う。画面は持たない（テストからも使う）
// 決まり: 自分の6体の体力は、自分のスマホが決める。相手に あたえた傷は「合計」で伝えるので、知らせがぬけても、つなぎ直せば必ず同じになる
// 勝ち負け: みんな たおれた（こうさんした）ほうが伝え、相手の返事で決まる。どちらも たおれていたら ひきわけ。セーブには何も書かない
import { GRIP, Battle } from './battle.js';
import { Circle } from './circle.js';
import { kind, UNITS } from './data.js';
import * as R from './rules.js';

export const EVEN = 50, QUIET = 2.5, GIVE = 30, ASK = 30, SETUP = 60;      // そろえるレベル / 相手の知らせが とぎれたら止める秒 / つながるのを待つ秒 / 返事を待つ秒 / したくを待つ秒
const HIT = 0.16, WAZA = 0.2, CAP = 0.42, HEAL = 0.26, REST = 0.4, HEAT = 75;   // 味方どうしの強さに合わせた倍率。HEAT 秒をすぎると、だんだん傷が大きくなる
const THEMES = ['field', 'wood', 'shore', 'hill', 'summer', 'winter', 'storm'];
const OFF = ['one', 'all'], clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const num = (v, a, b) => (Number.isFinite(v) && v >= a && v <= b ? v : null), int = (v, a, b) => (Number.isInteger(v) && v >= a && v <= b ? v : null);
const six = (v, f) => { if (!Array.isArray(v) || v.length !== 6) return null; const o = v.map(f); return o.includes(null) ? null : o; };
const formed = (id, form) => { const u = UNITS[id]; return form && u.evo ? { ...u, ...u.evo[form - 1] } : u; };

// 隊を、対戦に出す形にする。セーブの中身はさわらない。even: みんなのレベルを そろえる
export function teamOf(s, even) {
  const c = structuredClone(s); if (even) for (const id of c.party.order) if (id) R.setLv(c, EVEN, id);
  return R.battleParty(c).map((a) => a && { ...a, hp: a.max, warm: 0, lv: R.lvOf(c, a.id) });
}
export const pack = (team) => team.map((a) => (a ? [kind(a.id), a.form || 0, a.lv, a.max, ...[a.atk, a.mag, a.def].map((v) => Math.round(v * 10) / 10)] : 0));
// 届いた知らせの、形と範囲をたしかめる。おかしい物は null
export function checkVs(m) {
  const id = typeof m.id === 'string' && /^[a-z0-9.]{2,24}$/.test(m.id) ? m.id : null; if (!id) return null;
  if (m.k === 'vq') return { k: 'vq', id, even: !!m.even };                    // もうしこみ
  if (m.k === 'vn') return { k: 'vn', id, why: ['busy', 'no', 'stop', 'team'].includes(m.why) ? m.why : 'no' };   // ことわる・やめる
  if (m.k === 'vt') { const t = six(m.t, (q) => (q === 0 ? 0 : Array.isArray(q) && typeof q[0] === 'string' && Object.hasOwn(UNITS, q[0]) && int(q[1], 0, UNITS[q[0]].evo?.length || 0) !== null && int(q[2], 1, 99) !== null && num(q[3], 1, 1e5) !== null && [4, 5, 6].every((i) => num(q[i], 0, 1e4) !== null) ? q.slice(0, 7) : null)); return t?.some(Boolean) ? { k: 'vt', id, t } : null; }   // 隊
  if (m.k === 'vr') return { k: 'vr', id };                                     // したくができた
  if (m.k === 'va') { const a = int(m.a, 0, 5), f = int(m.f, -1, 5); return a === null || f === null ? null : { k: 'va', id, a, f, w: m.w ? 1 : 0 }; }   // 見せるための動き
  if (m.k === 'vs') { const t = six(m.t, (v) => num(v, 0, 1e7)), g = six(m.g, (v) => num(v, 0, 1e7)), h = six(m.h, (v) => num(v, 0, 1e5)), l = six(m.l, (v) => num(v, 0, 100)), f = six(m.f, (v) => int(v, 0, 15)), r = int(m.r, -1e6, 1e6); return t && g && h && l && f && r !== null ? { k: 'vs', id, t, g, h, l, f, r, e: m.e ? 1 : 0 } : null; }   // いまの様子
  if (m.k === 'vo') return ['win', 'lose', 'draw', 'void'].includes(m.r) ? { k: 'vo', id, r: m.r } : null;      // 決着（送った側から見た）
  if (m.k === 'vg') return { k: 'vg', id, y: m.y ? 1 : 0 };                     // もう一回
  return null;
}

// 相手の輪。回すのは相手の指なので、届いた向きに合わせるだけ
class Far extends Circle {
  constructor(b, name) { super(b, { name }); for (const f of b.foes) f.seat = f.at; for (const f of b.foes) f.rear = undefined; this.mark(); }
  tick(dt) { for (const f of this.b.foes) f.fresh = Math.max(0, f.fresh - dt); }
  hot() { return false; }
  to(rot) { const n = rot - this.rot; if (!n) return; this.rot = rot; this.mark(); this.b.push('spin', { n: clamp(n, -6, 6) }); this.retarget(); }
}

export class Versus extends Battle {
  // mine: teamOf の隊。theirs: 届いた隊（vt）。act(a, f, w): 動きを伝える
  constructor({ mine, theirs, name, act = () => {}, rnd }) {
    super({ allies: mine, foes: [], ...(rnd ? { rnd } : {}) }); this.vs = true; this.out = act; this.dirty = true; this.hold = false; this.done = false;
    this.foes = theirs.flatMap((q, at) => { if (!q) return []; const [id, form, lv, max, atk, mag, def] = q, u = formed(id, form); return [{ id, look: { id, form }, at, lv, name: u.name, f: { name: u.name, rank: u.rank, waza: u.waza, atk, mag, def, spd: u.spd, curse: 0, big: [] }, hp: max, max, act: 0, big: 1e9, bigs: 0, wind: null, stun: 0, open: 0, phase: 0, light: 0 }]; }).map((f, i) => ({ ...f, i }));
    this.mine = this.foes.map(() => 0); this.theirs = this.foes.map(() => 0); this.sent = Array(6).fill(0); this.got = Array(6).fill(0); this.ring = new Far(this, name); this.ring.retarget();
  }
  heat() { return 1 + Math.max(0, this.time - HEAT) / 30; }
  canPeak() { return false; }                                   // 対戦では、道具と特別な姿は使わない
  eats() { return false; }
  likes() { return null; }
  item() { return false; }
  state() {
    return { t: this.sent, g: this.got, h: this.allies.map((a) => (a.empty ? 0 : Math.round(a.hp * 10) / 10)), l: this.allies.map((a) => Math.round(a.gauge || 0)), f: this.allies.map((a) => (a.curse ? 1 : 0) | (a.shield > 0 ? 2 : 0) | (a.cast ? 4 : 0) | (a.cheer > 0 ? 8 : 0)), r: this.rot, e: this.done ? 1 : 0 };
  }
  hit(f, dmg, a, waza) {
    if (!f || f.hp <= 0 || f.rear || this.done) return;
    dmg *= (waza ? WAZA : HIT) * this.heat(); if (f.shield) dmg *= 0.45; if (!waza && this.ring.cover(f)) dmg *= 0.72;
    dmg = Math.max(1, Math.round(Math.min(dmg, f.max * CAP * this.heat()))); this.sent[f.at] += dmg; this.mine[f.i] += dmg; a.dealt = (a.dealt || 0) + Math.min(f.hp, dmg);
    f.hp = Math.max(1, f.hp - dmg); this.dirty = true; this.push('hit', { f: f.i, dmg, a: a.i, waza });      // たおれたかどうかは、相手の知らせで決まる
  }
  heal(a, v) { const n = super.heal(a, v * HEAL / this.heat()); if (n) this.dirty = true; return n; }
  raise(a, v) { const ok = super.raise(a, v * 0.7); if (ok) this.dirty = true; return ok; }
  rotate(n) { const was = this.rot; super.rotate(n); if (this.rot !== was) this.dirty = true; }
  allyAct(a) { const f = this.foe; if (!f) return; const n = this.ev.length; super.allyAct(a); if (this.ev.slice(n).some((e) => e.type === 'attack')) this.out(a.i, f.at, 0); }
  begin(i) { const ok = super.begin(i); if (ok) this.dirty = true; return ok; }
  waza(i, score) { const f = this.foe; if (!f || this.hold) { if (this.allies[i]) this.allies[i].cast = false; return false; } const ok = super.waza(i, score); if (ok) { this.dirty = true; this.out(i, f.at, 1); } return ok; }
  end(r) {                                                     // 自分では決めない。たおれた・こうさんしたことを伝えて、返事をまつ
    if (this.result || this.done || r === 'win') return; this.done = true; this.dirty = true; for (const a of this.allies) a.cast = false; this.push('waitend', {});
  }
  settleEnd(r) { if (this.result) return; super.end(r); }
  tick(dt) {
    if (this.hold || this.done || !this.foe) return;
    const back = this.allies.map((a) => (!a.down && !this.isFront(a) && !a.curse ? a.hp : null)), was = this.heat(); super.tick(dt);
    back.forEach((hp, i) => { const a = this.allies[i]; if (hp !== null && a.hp > hp && !this.isFront(a)) a.hp = hp + (a.hp - hp) * REST / was; });      // うしろで いえる早さ
    if (was === 1 && this.heat() > 1) this.push('text', { text: '勝負が、あつくなってきた！ ダメージアップ！' });
  }
  // 相手の様子が届いた
  hear(m) {
    if (this.result) return;
    m.t.forEach((t, i) => {                                      // うけた傷
      const a = this.allies[i], n = t - this.got[i]; if (!(n > 0)) return; this.got[i] = t; this.dirty = true; if (a.empty || a.down || this.done) return;
      const d = Math.max(1, Math.round(n)); a.hp = Math.max(0, a.hp - d); if (a.hp < 0.5) a.hp = 0; a.gauge = clamp(a.gauge + 4, 0, 100); this.push('hurt', { a: i, dmg: d, big: d > a.max * 0.2 });
      if (!a.hp) { a.down = true; a.cast = a.curse = false; this.push('down', { a: i }); if (this.allies.every((x) => x.down)) this.end('lose'); else this.settle(); }
    });
    for (const f of this.foes) {                                 // 相手の体力は、相手の言う値から、まだ届いていない傷を引いた分
      const hp = m.h[f.at], left = Math.max(0, this.sent[f.at] - m.g[f.at]), now = hp <= 0 ? 0 : Math.max(1, hp - left), was = f.hp, k = m.f[f.at];
      if (now <= 0 && was > 0) { f.hp = 0; this.push('beat', { f: f.i }); } else if (now > 0 && was <= 0) { f.hp = Math.min(f.max, now); this.push('frise', { f: f.i }); } else if (was > 0) { f.hp = Math.min(f.max, now); if (!f.rear && now - was > f.max * 0.04) this.push('fheal', { f: f.i, to: f.i, v: Math.round(now - was) }); }
      f.light = m.l[f.at]; f.curse = !!(k & 1); f.shield = !!(k & 2); f.cheer = !!(k & 8); const cast = !!(k & 4); if (cast && !f.cast) this.push('fcast', { f: f.i }); f.cast = cast && f.hp > 0;
    }
    this.ring.to(m.r); this.ring.retarget();
  }
  // 相手の動き。見せるためと、わざに ときどき まじる ふういん
  show(m) {
    const f = this.foes.find((q) => q.at === m.a); if (!f || this.result) return; const w = formed(f.id, f.look.form).waza, a = this.allies[m.f];
    if (m.w) this.push('fwaza', { f: f.i, name: w.name, hard: OFF.includes(w.kind) }); else if (a && !a.empty) this.push('bite', { f: f.i, a: a.i });
    if (m.w && OFF.includes(w.kind) && a && !a.empty && !a.down && !a.curse && this.allies.filter((x) => !x.down && !x.curse).length > 2 && this.allies.filter((x) => !x.down && x.curse).length < GRIP(f.f) && this.rnd() < 0.35) { a.soft = GRIP(f.f) < 2; a.bound = 0; a.curse = true; a.cast = false; this.dirty = true; this.push('curse', { a: a.i }); }
  }
}

// もうしこみ → 隊の見せ合い → したく → 戦い → 決着 → もう一回、の進み方。時間は tick(秒) で進む
// api: { host, name, send(m), free()=もうしこみを受けられる, onAsk(even), onMatch()=決まった, onTeam(theirs), onBegin()=ふたりとも したくができた, onCancel(why, st), onOver(r), onAgain(y), onRematch() }
export class Duel {
  constructor(api) { this.api = api; this.st = 'idle'; this.id = ''; this.n = 0; this.score = { win: 0, lose: 0, draw: 0 }; this.past = {}; this.b = null; this.up = true; this.t = 0; }
  send(m) { this.api.send({ ...m, id: m.id || this.id }); }
  go(st) { this.st = st; this.t = 0; }
  reset() { this.go('idle'); this.b = null; this.theirs = this.mine = null; this.again = this.want = false; }
  // ---- はじめるまで
  ask(team, even) { this.reset(); this.id = `${this.api.host ? 'h' : 'g'}${Date.now().toString(36)}.${this.n++}`; this.team = team; this.even = even; this.send({ k: 'vq', even }); this.go('ask'); }
  answer(yes, team, why = 'no') { if (this.st !== 'asked') return false; if (!yes) { this.send({ k: 'vn', why }); this.reset(); return false; } this.team = team; this.prepare(); return true; }
  prepare() { this.mine = this.team(this.even); this.theirs = this.ready = this.met = null; this.go('setup'); this.send({ k: 'vt', t: pack(this.mine) }); if (this.early?.id === this.id) { const m = this.early; this.early = null; this.message(m); } }
  // モデルがそろった。どちらもそろったら、はじめる
  set() { if (this.st !== 'setup') return; this.ready = true; this.send({ k: 'vr' }); this.both(); }
  both() { if (this.st === 'setup' && this.ready && this.met) { this.go('go'); this.api.onBegin(); } }
  stop(why = 'stop') { if (['ask', 'asked', 'setup', 'go'].includes(this.st)) this.send({ k: 'vn', why }); this.reset(); }
  cancel(why) { const was = this.st; this.reset(); if (was !== 'idle') this.api.onCancel(why, was); }
  // ---- 戦い
  fight(rnd) { this.b = new Versus({ mine: this.mine, theirs: this.theirs, name: this.api.name, rnd, act: (a, f, w) => this.send({ k: 'va', a, f, w }) }); this.heard = -2; this.next = 0; this.go('fight'); return this.b; }
  over(r, tell = true) {
    if (this.st !== 'fight') return; const b = this.b; this.past = { id: this.id, r }; if (tell) this.send({ k: 'vo', r }); this.score[r] !== undefined && this.score[r]++; this.go('end'); this.again = this.want = false; b.hold = false; b.settleEnd(r); this.api.onOver(r);
  }
  // 戦いを、勝ち負けなしで やめる（通信がもどらない時）
  quit() { this.over('void'); }
  // ---- もう一回
  more(y) { if (this.st !== 'end') return; this.want = y; this.send({ k: 'vg', y: y ? 1 : 0 }); if (!y) return this.reset(); this.rematch(); }
  rematch() { if (this.st !== 'end' || !this.want || !this.again) return; const [a, n, k] = this.id.split('.'); this.id = `${a}.${n}.${(+k || 0) + 1}`; this.want = this.again = false; this.prepare(); this.api.onRematch(); }
  theme() { let h = 0; for (const c of this.id) h = (h * 31 + c.charCodeAt(0)) >>> 0; return THEMES[h % THEMES.length]; }
  link(up) { this.up = up; if (!up) { this.again = false; if (['ask', 'asked', 'setup', 'go'].includes(this.st)) this.cancel('cut'); else if (this.st === 'end') this.api.onAgain(false); } }
  off() { this.up = false; if (this.st === 'fight') this.over('void', false); else this.link(false); }
  get left() { return this.st === 'fight' && this.b.hold ? Math.max(0, Math.ceil(GIVE - this.heard)) : 0; }
  tick(dt) {
    this.t += dt; if (this.st === 'ask' && this.t > ASK) { this.send({ k: 'vn', why: 'stop' }); this.cancel('quiet'); } else if (this.st === 'asked' && this.t > ASK + 2) this.cancel('stop'); else if (this.st === 'setup' && this.t > SETUP) { this.send({ k: 'vn', why: 'stop' }); this.cancel('quiet'); }
    if (this.st !== 'fight') return; const b = this.b; this.heard += dt; this.next -= dt; b.hold = this.heard > QUIET; if (this.heard > GIVE) return this.over('void');
    if (this.up && (this.next <= 0 || (b.dirty && this.next < 0.14))) { this.next = 0.2; b.dirty = false; this.send({ k: 'vs', ...b.state() }); }
  }
  message(raw) {
    const m = checkVs(raw); if (!m) return; const { api } = this;
    if (m.k === 'vq') {
      if (this.st === 'ask') { if (api.host) return; this.id = m.id; this.even = m.even; this.prepare(); api.onMatch(); return; }     // 同時に もうしこんだ。部屋の主のほうに合わせて、すぐはじめる
      if (this.st !== 'idle' || !api.free()) return this.send({ k: 'vn', id: m.id, why: 'busy' }); this.reset(); this.id = m.id; this.even = m.even; this.go('asked'); api.onAsk(m.even); return;
    }
    if (m.k === 'vs' && m.id === this.past.id && this.st !== 'fight') { if (m.id !== this.id || this.st !== 'setup') this.send({ k: 'vo', id: m.id, r: this.past.r }); return; }     // 決着の知らせが届いていない
    if (m.k === 'vg' && !m.y && m.id === this.past.id && this.st === 'setup') return this.cancel('stop');      // もう一回を おしたあとで、やめた
    if (m.id !== this.id) { if (this.st === 'ask' && m.k === 'vt') return; if (m.k === 'vt') this.early = m; return; }
    if (m.k === 'vn') { if (['ask', 'asked', 'setup', 'go'].includes(this.st)) this.cancel(m.why); }
    else if (m.k === 'vt') { if (this.st === 'ask') { this.prepare(); api.onMatch(); } if (this.st === 'setup' && !this.theirs) { this.theirs = m.t; api.onTeam(m.t); } }
    else if (m.k === 'vr') { this.met = true; this.both(); }
    else if (m.k === 'vg') { if (this.st === 'end') { this.again = !!m.y; api.onAgain(!!m.y); this.rematch(); } }
    else if (this.st !== 'fight') return;
    else if (m.k === 'va') { this.heard = 0; this.b.show(m); }
    else if (m.k === 'vs') { this.heard = 0; this.b.hold = false; this.b.hear(m); if (m.e) this.over(this.b.done ? 'draw' : 'win'); }
    else if (m.k === 'vo') this.over({ win: 'lose', lose: 'win', draw: 'draw', void: 'void' }[m.r], false);
  }
}
