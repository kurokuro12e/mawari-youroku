// サークル回転戦闘の決まり。画面も時計も持たず、tick(秒) で進み、起きたことを ev にためる
import { grown, UNITS, FOES, BIGS, LIKES } from './data.js';

// 枠 0=前左 1=前中 2=前右 3=後右 4=後中 5=後左（時計回り）
export const FRONT = [0, 1, 2];
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

// 隊の数に合わせた敵の強さ（1〜6体）。少ない時も、しくみを覚えながら勝てるように
export const SCALE = [0, 0.36, 0.40, 0.50, 0.72, 0.88, 1].map((hp, n) => ({ hp, atk: [0, 0.46, 0.58, 0.68, 0.84, 0.94, 1][n] }));
// あいた枠。戦わず、ねらわれない
const EMPTY = { empty: true, id: null, u: { name: '', role: 'none', roleName: '', spd: 0, waza: { kind: 'none', game: '' } }, hp: 0, max: 1, atk: 0, mag: 0, def: 0 };

export class Battle {
  constructor({ allies, foes, lv = null, rnd = Math.random, first = false }) {
    this.rnd = rnd; this.ev = []; this.result = null; this.time = 0; this.rot = 0; this.spin = 0; this.token = { used: false };
    this.allies = allies.map((a, i) => (!a ? { ...EMPTY, i, gauge: 0, act: 9, curse: false, down: true, cheer: 0, shield: 0 } : { ...a, u: a.u || UNITS[a.id], i, gauge: 15 + 10 * (i % 3), act: 0.4 + i * 0.17, curse: false, down: false, cheer: 0, shield: 0 }));
    const team = this.allies.filter((a) => !a.empty), size = team.length;
    // ひとりきりの時は、その子の攻めの力に合わせる。たて役・いやし役を選んでも、長引かないように
    const solo = size === 1 ? Math.min(1, (team[0].u.atk * 1.5 - 2) * team[0].u.spd / 9.5) : 1;
    this.foes = foes.map((id, i) => { const k = SCALE[FOES[id].lord ? Math.max(5, size) : FOES[id].boss ? Math.max(3, size) : size], g = grown(id, FOES[id].guard || FOES[id].boss ? null : lv), f = { ...g, hp: Math.round(g.hp * k.hp * solo), atk: g.atk * k.atk }; return { id, f, lv: g.lv, i, name: f.name, hp: f.hp, max: f.hp, act: 1.4 + i * 0.8, big: 7 + i * 5, bigs: i, wind: null, stun: first === 'nap' ? 6 : first ? 4 : 0 }; });
    this.target = 0; this.cool = { item: 0 }; this.settle(true);
    if (first) this.push('text', { text: first === 'nap' ? 'ねているすきに、先手をとった！' : '先手をとった！' });
  }
  push(type, d = {}) { this.ev.push({ type, ...d }); }
  slotOf(i) { return (((i + this.rot) % 6) + 6) % 6; }
  at(slot) { return this.allies[(((slot - this.rot) % 6) + 6) % 6]; }
  isFront(a) { return this.slotOf(a.i) < 3; }
  get front() { return FRONT.map((k) => this.at(k)); }
  get foe() { const t = this.foes[this.target]; return t?.hp > 0 ? t : this.foes.find((f) => f.hp > 0); }

  // その向きにした時、前衛で戦える数
  force(rot) { return this.allies.filter((a) => !a.down && (((a.i + rot) % 6) + 6) % 6 < 3).length; }
  // 前衛が からっぽになる向きでは止まらず、つぎに だれかが前に来る所まで進む
  reach(n) { const d = Math.sign(n); for (let k = Math.abs(n); k < Math.abs(n) + 6; k++) if (this.force(this.rot + d * k)) return d * k; return 0; }
  // 前の3体がみんな たおれたら、うしろの仲間が前へ出る
  settle(quiet) {
    if (this.result || this.force(this.rot)) return;
    const n = [1, -1, 2, -2, 3].map((k) => [k, this.force(this.rot + k) - Math.abs(k) * 0.1]).filter(([k]) => this.force(this.rot + k)).sort((a, b) => b[1] - a[1])[0]?.[0]; if (!n) return;
    this.rot += n; if (!quiet) { this.push('rotate', { n }); this.push('text', { text: '仲間が、前へとびだした！' }); }
  }
  get alone() { return this.allies.filter((a) => !a.down).length === 1; }
  rotate(n) {                                                  // +1 = 時計回りに1マス
    if (this.result || !n || !(n = this.reach(n))) return;
    this.rot += n;
    for (const f of this.foes) if (f.wind?.kind === 'fog') { f.wind.spun += Math.abs(n); if (f.wind.spun >= 3) { this.push('dodge', { text: '霧を吹きはらった！' }); this.cancel(f, true); } }
    this.push('rotate', { n });
  }
  aim(i) { if (this.foes[i]?.hp > 0) { this.target = i; this.push('aim', { i }); return true; } return false; }

  hurt(a, dmg, big) {
    if (a.down) return;
    if (a.shield > 0) dmg *= 0.45;
    dmg = Math.max(1, Math.round(dmg));
    a.hp = Math.max(0, a.hp - dmg); a.gauge = clamp(a.gauge + 6, 0, 100);
    this.push('hurt', { a: a.i, dmg, big });
    if (!a.hp) { a.down = true; a.cast = false; a.curse = false; this.push('down', { a: a.i }); }   // たおれたら、この戦いの間は起き上がらない
    if (this.allies.every((x) => x.down)) return this.end('lose');
    if (a.down) { this.settle(); for (const f of this.foes) if (f.wind?.kind === 'lock' && this.alone && f.wind.slot === undefined) { const x = this.allies.find((q) => !q.down); Object.assign(f.wind, { unit: x.i, slot: this.slotOf(x.i) }); } }
  }
  hit(f, dmg, a, waza) {
    if (!f || f.hp <= 0) return;
    dmg = Math.max(1, Math.round(dmg * (f.stun > 0 && f.f.boss ? 1.5 : 1)));      // しぼんだヌシには、よく効く
    f.hp = Math.max(0, f.hp - dmg); this.push('hit', { f: f.i, dmg, a: a.i, waza });
    if (!f.hp) { f.wind = null; this.push('beat', { f: f.i }); if (this.foes.every((x) => x.hp <= 0)) this.end('win'); }
    else if (f.f.rage && !f.mad && f.hp < f.max * 0.4) { f.mad = true; this.push('text', { text: '暴走が、はげしくなった！' }); }
    else if (f.wind?.kind === 'gale' && (f.wind.spun += dmg) >= f.wind.need) { this.push('dodge', { text: 'ふくろがしぼんだ！ いまだ！' }); this.cancel(f, true); f.stun = 6; }
  }
  heal(a, v) { if (a.down) return 0; const n = Math.min(a.max - a.hp, Math.max(1, Math.round(v))); a.hp += n; if (n) this.push('heal', { a: a.i, v: Math.max(1, Math.round(n)) }); return n; }
  end(r) { if (!this.result) { this.result = r; this.push('end', { result: r }); } }
  dmg(atk, def, pow = 1) { return Math.max(1, (atk * 1.5 - def * 0.7) * pow * (0.9 + this.rnd() * 0.2)); }

  allyAct(a) {
    const pw = (a.cheer > 0 ? 1.35 : 1) * (a.curse ? 0.6 : 1);
    if (a.u.role === 'heal') {
      const w = this.front.filter((x) => !x.down && x.hp < x.max * 0.75).sort((x, y) => x.hp / x.max - y.hp / y.max)[0];
      if (w) { this.push('cast', { a: a.i }); this.heal(w, (5 + a.mag * 0.55) * pw); a.gauge = clamp(a.gauge + 7, 0, 100); return; }
    }
    if (a.u.role === 'cheer' && this.rnd() < 0.35) { this.push('cast', { a: a.i }); for (const x of this.front) if (!x.down) x.gauge = clamp(x.gauge + 8, 0, 100); return; }
    this.push('attack', { a: a.i, f: this.foe.i });
    this.hit(this.foe, this.dmg(a.atk, this.foe.f.def, pw), a); a.gauge = clamp(a.gauge + 7, 0, 100);
  }
  cancel(f, ok) { f.wind = null; f.big = ((f.f.boss || f.f.rage) && f.hp < f.max * 0.4 ? 5 : 9) + this.rnd() * (f.f.boss ? 2 : 4);   // ヌシは弱ると、大技がふえる
    f.act = 1.6; if (ok) for (const x of this.front) if (!x.down) x.gauge = clamp(x.gauge + 12, 0, 100); }

  windUp(f) {
    let kind = f.f.big[f.bigs++ % f.f.big.length]; const tank = this.allies.find((x) => x.u.role === 'guard' && !x.down);
    if (kind === 'slam' && !tank) kind = 'lock';                // 受けられる仲間がいなければ、受ける技は出さない
    const b = BIGS[kind], alive = this.front.filter((x) => !x.down);
    if (!alive.length) { f.big = 2; return; }
    f.wind = { kind, t: b.time, max: b.time, spun: 0 };
    if (kind === 'gale') f.wind.need = Math.round(f.max * 0.12);
    if (kind === 'lock') { f.wind.unit = alive[Math.floor(this.rnd() * alive.length)].i; if (this.alone) f.wind.slot = this.slotOf(f.wind.unit); }   // ひとりだけの時は うしろへ下がれないので、印の場所から動けばよい
    if (kind === 'slam') { const k = this.slotOf(tank.i); const free = FRONT.filter((q) => q !== k), full = free.filter((q) => !this.at(q).empty), c = full.length ? full : free; f.wind.slot = c[Math.floor(this.rnd() * c.length)]; }
    this.push('wind', { f: f.i, kind });
  }
  strike(f) {
    const w = f.wind, pw = f.f.atk;
    this.push('strike', { f: f.i, kind: w.kind });
    let ok = false;
    if (w.kind === 'lock') {
      const a = this.allies[w.unit];
      if (!this.isFront(a) || a.down || (w.slot !== undefined && this.slotOf(a.i) !== w.slot)) { ok = true; this.push('dodge', { text: 'うまくかわした！' }); } else this.hurt(a, this.dmg(pw, a.def, 2.6), true);
    } else if (w.kind === 'slam') {
      const a = this.at(w.slot);
      if (a.down) ok = true;
      else if (a.u.role === 'guard') { ok = true; this.push('dodge', { text: `${a.u.name}が受けとめた！` }); this.hurt(a, this.dmg(pw, a.def, 0.7)); } else this.hurt(a, this.dmg(pw, a.def, 2.9), true);
    } else if (w.kind === 'gale') {                            // 前衛みんなが吹きとばされ、輪が半回転する
      for (const a of this.front) this.hurt(a, this.dmg(pw, a.def, 1.7), true);
      if (!this.result) { this.rotate(3); this.push('text', { text: '輪が吹きまわされた！' }); }
    } else for (const a of this.front) if (!a.down) { this.hurt(a, this.dmg(pw, a.def, 0.9), true); if (!a.down && !a.curse) { a.curse = true; this.push('curse', { a: a.i }); } }
    this.cancel(f, ok);
  }

  tick(dt) {
    if (!this.result) for (const a of this.front) if (!a.down) a.out = (a.out || 0) + dt;      // まえで戦った時間。けいけんの分けかたに使う
    if (this.result) return;
    this.time += dt;
    for (const k of Object.keys(this.cool)) this.cool[k] = Math.max(0, this.cool[k] - dt);
    for (const a of this.allies) {
      const front = this.isFront(a);
      a.cheer = Math.max(0, a.cheer - dt); a.shield = Math.max(0, a.shield - dt);
      if (a.down) continue;
      if (front) {
        a.gauge = clamp(a.gauge + dt * (a.curse ? 0 : a.pal ? 2 : 1), 0, 100);   // 相棒は、前でもわざの光がたまりやすい
        if (a.curse && this.alone) { if ((a.bound = (a.bound || 0) + dt) > 8) { a.bound = 0; a.curse = false; this.push('clean', { a: a.i }); } }   // ひとりきりだと うしろへ回せないので、しばらくすると自然にとける
        if (a.curse) { a.poison = (a.poison || 0) + dt; if (a.poison > 2.5) { a.poison = 0; if (a.hp > 1) { a.hp = Math.max(1, a.hp - Math.ceil(a.max * 0.04)); this.push('ache', { a: a.i }); } } }
        a.act -= dt * a.u.spd * (a.curse ? 0.7 : 1);
        if (a.act <= 0) { a.act = 2.1 + this.rnd() * 0.3; this.allyAct(a); if (this.result) return; }
      } else {
        a.gauge = clamp(a.gauge + dt * (a.curse ? 1.5 : 4.5), 0, 100);
        if (!a.curse) a.hp = Math.min(a.max, a.hp + a.max * 0.022 * dt);
      }
    }
    for (const f of this.foes) {
      if (f.hp <= 0) continue;
      if (f.stun > 0) { f.stun -= dt; continue; }
      if (f.wind) { f.wind.t -= dt; if (f.wind.t <= 0) this.strike(f); if (this.result) return; continue; }
      f.big -= dt;
      if (f.big <= 0 && !this.foes.some((x) => x.wind)) { this.windUp(f); continue; }  // 予告は同時に1つまで
      f.act -= dt * f.f.spd;
      if (f.act <= 0) {
        f.act = 2.0 + this.rnd() * 0.5;
        const pool = this.front.filter((x) => !x.down);          // 前衛には、いつも だれかがいる
        const guard = pool.find((x) => x.u.role === 'guard');
        const a = guard && this.rnd() < 0.4 ? guard : pool[Math.floor(this.rnd() * pool.length)];
        this.push('bite', { f: f.i, a: a.i }); this.hurt(a, this.dmg(f.f.atk, a.def));
        if (this.result) return;
        if (!a.down && !a.curse && this.rnd() < f.f.curse * 0.4) { a.curse = true; this.push('curse', { a: a.i }); }
      }
    }
  }

  ready(i) { const a = this.allies[i]; return !!a && !a.down && !a.curse && a.gauge >= 100 && !this.result; }
  can(i) { return this.ready(i) && this.isFront(this.allies[i]); }   // わざを出せるのは前衛だけ。後ろでためて、前に回して使う
  // わざの準備に入る。打つまでの間も戦いは進む。ふういんや大風で後ろへ回されても打てるが、たおれると出せない
  begin(i) { if (!this.can(i)) return false; this.allies[i].cast = true; return true; }
  casting(i) { const a = this.allies[i]; return !!a?.cast && !a.down && !this.result; }
  waza(i, score) {                                             // score: ミニゲームの出来 0〜1
    if (!this.can(i) && !this.casting(i)) return false;
    this.allies[i].cast = false;
    const a = this.allies[i], w = a.u.waza, k = 0.55 + 0.45 * clamp(score, 0, 1);
    a.gauge = 0; this.push('waza', { a: i, name: w.name, good: score > 0.75 });
    if (w.kind === 'all') for (const f of this.foes) this.hit(f, this.dmg(a.mag, f.f.def, w.power * k), a, true);
    else if (w.kind === 'one') this.hit(this.foe, this.dmg(a.mag, this.foe.f.def, w.power * k), a, true);
    else if (w.kind === 'heal') for (const x of this.allies) this.heal(x, x.max * w.power * k * (0.85 + a.mag * 0.015));
    else if (w.kind === 'shield') for (const x of this.allies) x.shield = 5.4 + 8 * k * w.power + a.mag * 0.15;
    else for (const x of this.allies) { x.cheer = 4.8 + 10 * k + a.mag * 0.13; if (x !== a && !x.down) x.gauge = clamp(x.gauge + 25 * k, 0, 100); }
    return true;
  }
  // かいふう。ふういん（curse）された仲間を、うしろへ回してから、鍵を回してとく
  sealed(i) { const a = this.allies[i]; return !this.result && !!a?.curse && !a.down && !this.isFront(a); }
  unseal(i) {
    if (!this.sealed(i)) return false;
    this.allies[i].curse = false; this.push('clean', { a: i }); return true;
  }
  // ねらっている敵に食べものをあげる。1体に1回。大好物なら夢中になって、しばらく手が止まる
  feed(food) {
    const f = this.foe; if (this.result || this.cool.item > 0 || !f || f.love || f.f.boss || f.f.guard) return false;
    const like = LIKES[f.id] === food; f.love = like ? 1 : 0.35; this.cool.item = 6;
    if (!f.wind) f.stun = Math.max(f.stun || 0, like ? 3.5 : 1.2);
    this.push('feed', { f: f.i, food, like }); return true;
  }
  get love() { return Object.fromEntries(this.foes.filter((f) => f.love).map((f) => [f.id, f.love])); }
  item(i, heal) {
    const a = this.allies[i];
    if (this.result || this.cool.item > 0 || !a || a.down || a.hp >= a.max || !this.isFront(a)) return false;   // 道具がとどくのも前衛だけ
    this.heal(a, heal); this.cool.item = 6; return true;
  }
}
