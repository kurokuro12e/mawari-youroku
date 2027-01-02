// サークル回転戦闘の決まり。画面も時計も持たず、tick(秒) で進み、起きたことを ev にためる
import { grown, ITEMS, UNITS, FOES, BIGS, LIKES, kind } from './data.js';
import { GRADES, HONKI, honkiLv } from './honki.js';
import { Circle } from './circle.js';

// 枠 0=前左 1=前中 2=前右 3=後右 4=後中 5=後左（時計回り）
export const FRONT = [0, 1, 2];
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

// 隊の数に合わせた敵の強さ（1〜6体）。少ない時も、しくみを覚えながら勝てるように
export const SCALE = [0, 0.36, 0.40, 0.50, 0.72, 0.88, 1].map((hp, n) => ({ hp, atk: [0, 0.46, 0.58, 0.68, 0.84, 0.94, 1][n] }));
// あいた枠。戦わず、ねらわれない
const EMPTY = { empty: true, id: null, u: { name: '', role: 'none', roleName: '', spd: 0, waza: { kind: 'none', game: '' } }, hp: 0, max: 1, atk: 0, mag: 0, def: 0 };

// 部位のある相手（大風のヌシ）。左右は、画面で見た向き
export const PARTS = [{ key: 'left', name: '左の羽' }, { key: 'head', name: '頭' }, { key: 'right', name: '右の羽' }, { key: 'belly', name: 'お腹' }], HEAD = 1, BELLY = 3;
// 部位の名前・体力（全体に対する割合）・せりふ。wind=大風のヌシ、giant=巨大ヌシ（画面いっぱいの よろいクジラ。両のひれ・ひたいの古傷前・口）
const PART_HP = [0.15, 0.17, 0.15, 0.08];
export const KITS = {
  wind: { parts: PARTS, hp: PART_HP, puff: 'gale', hide: '頭を、羽でかくした！ 羽をねらえ！', belly: 'ふくろがやぶれた！ 大風が止まった！', daze: '目をまわした！ 攻撃が弱まった！', fall: 'おちてきた！ いまだ、頭をねらえ！', limb: (n) => `${n}が傷ついた！ 風が弱まった！`, mend: ['羽の傷が、なおってしまった！', 'ふくろの傷が、なおってしまった！'],
    veiled: '頭は、羽でかくれている。羽をねらえ！', aim: { head: '頭をねらえ！ 大ダメージだが、はずれやすい', hot: 'お腹をねらえ！ いまなら大ダメージ！', cold: 'お腹は、ふくらんだ時に ねらうといい', limb: (n) => `${n}をねらえ！ 風のわざが弱くなる` }, tag: { head: '大ダメージ', belly: 'ふくらむ時', limb: '風を弱める', dazed: 'めまい', torn: 'やぶれた', hurt: '傷ついた' }, hint: '羽・頭・お腹を、ねらい分けよう！' },
  giant: { parts: [{ key: 'left', name: '左のひれ' }, { key: 'head', name: 'ひたいの古傷' }, { key: 'right', name: '右のひれ' }, { key: 'belly', name: '口' }], hp: [0.13, 0.17, 0.13, 0.08], puff: 'inhale', hide: 'ひれで、顔をまもった！ ひれをねらえ！', belly: '口が、ばくんと とじた！', daze: '古傷に、ガツンと ひびいた！ 攻撃が弱まった！', fall: '巨体が、ずしんと しずんだ！ いまだ、ひたいの古傷をねらえ！', limb: (n) => `${n}が しびれた！ そのひれの大技は、もう出せない！`, mend: ['ひれのしびれが、とれてしまった！', '口が、またひらいた！'],
    veiled: 'ひたいの古傷は、ひれでかくれている。ひれをねらえ！', aim: { head: 'ひたいの古傷をねらえ！ 大ダメージだが、はずれやすい', hot: '口をねらえ！ いまなら大ダメージ！', cold: '口は、あいた時に ねらうといい', limb: (n) => `${n}をねらえ！ しびれさせると、ひれの大技が止まる` }, tag: { head: '大ダメージ', belly: 'あいた時', limb: '大技を止める', dazed: 'ゆらゆら', torn: 'とじた', hurt: 'しびれた', stuck: 'めりこみ！' }, hint: 'でかい……！ ひれ・ひたい・口を、ねらい分けよう！' },
};
export const kitOf = (f) => KITS[f.f.parts === true ? 'wind' : f.f.parts] || KITS.wind, puffs = (k) => k === 'gale' || k === 'inhale', HAND = { 0: [0, 1], 2: [1, 2] }, LEAP = 1.25;   // HAND=その手が おおう前の枠、LEAP=なぎはらいを とびこえられる、さいごの秒
const WING = 26, DAZE = 16, TORN = 24;          // 部位の体力（全体に対する割合）と、傷がなおるまでの秒
const KIN = 0.075, COVER = 0.35;                                 // よばれた仲間の体力（ボスに対する割合）と、かばわれている間に通る傷
export const DUO = 1.7;                                          // ふたりの時の、敵の体力
export const PEAK = 28;                                         // 特別な姿でいられる秒数
// いちどに ふういんできる数。3体は SS だけ、ヌシとランクAは2体、ふつうの妖は1体（しばらくすると自然にとける）
export const GRIP = (f) => (f.rank === 'SS' ? 3 : f.boss || f.guard ? 2 : 1), SOFT = 10;
export class Battle {
  constructor({ allies, foes, lv = null, rnd = Math.random, first = false, grade = 'usual', team: near = 0, ring = null, tough = [1, 1] }) {   // grade: 再戦の強さ。team: 隊のレベル（本気の相手が追いついてくる）。ring: ライバルの輪 { name, style }。tough: 敵の体力と攻めの倍率
    this.grade = grade;
    this.rnd = rnd; this.ev = []; this.result = null; this.time = 0; this.rot = 0; this.spin = 0; this.token = { used: false };
    this.allies = allies.map((a, i) => (!a ? { ...EMPTY, i, gauge: 0, act: 9, curse: false, down: true, cheer: 0, shield: 0 } : { ...a, u: a.u || UNITS[a.id], i, gauge: 15 + 10 * (i % 3) + (a.warm || 0), act: 0.4 + i * 0.17, curse: false, down: false, cheer: 0, shield: 0 }));
    const team = this.allies.filter((a) => !a.empty), size = team.length;
    // ひとりきりの時は、その子の攻めの力に合わせる。たて役・いやし役を選んでも、長引かないように
    const solo = size === 1 ? Math.min(1, (team[0].u.atk * 1.5 - 2) * team[0].u.spd / 9.5) : 1;
    this.foes = foes.map((id, i) => { const k = SCALE[FOES[id].lord ? Math.max(5, size) : FOES[id].boss ? Math.max(3, size) : size], g = grown(id, FOES[id].guard || FOES[id].boss ? null : lv), q = GRADES[grade], own = grade === 'honki' && HONKI[id], up = own ? honkiLv(g.lv, near) - g.lv : 0, f = { ...g, hp: Math.round(g.hp * k.hp * solo * q.hp * (1 + (own ? own[3] * 1.5 : 0) * up)), atk: g.atk * k.atk * q.atk * (own ? own[2] * (1 + own[3] * up) : 1), ...(own ? { habit: own[0], big: own[1] } : {}) }; return { id, f, honki: !!own, phase: 0, chain: -1, open: 0, lv: g.lv && g.lv + up, i, name: f.name, hp: f.hp, max: f.hp, act: 1.4 + i * 0.8, big: 7 + i * 5, bigs: i, wind: null, stun: first === 'nap' ? 6 : first ? 4 : 0, ...(f.parts ? { parts: kitOf({ f }).hp.map((k) => ({ hp: Math.round(f.hp * k), max: Math.round(f.hp * k), broken: 0 })), part: 0, veil: 0, hide: 8, dealt: [0, 0, 0, 0], heard: [0, 0, 0, 0] } : {}) }; });
    for (const f of this.foes) { f.hp = f.max = Math.round(f.max * tough[0]); f.f.atk *= tough[1]; if (f.parts) for (const p of f.parts) p.hp = p.max = Math.round(p.max * tough[0]); }
    for (const f of [...this.foes]) this.muster(f);
    this.rest = 0; this.target = 0; this.cool = { item: 0 }; this.co = null; this.bench = false; this.combo = 0; this.mine = this.foes.map(() => 0); this.theirs = this.foes.map(() => 0); this.settle(true); this.ring = ring ? new Circle(this, ring) : null;
    if (first) this.push('text', { text: first === 'nap' ? 'ねているすきに、先手をとった！' : '先手をとった！' });
  }
  // ボスが とちゅうで呼ぶ仲間と、つぎの姿を、はじめから数に入れておく（ふたりの時も、番号がずれない）
  muster(f) {
    const make = (id, o, x) => { const g = { ...FOES[id], ...o }, q = { id, f: g, honki: false, phase: 0, chain: -1, open: 0, lv: f.lv, i: this.foes.length, name: g.name, hp: 0, max: Math.round(g.hp), act: 1.6 + 0.7 * (this.foes.length % 2), big: 1e9, bigs: 0, wind: null, stun: 0, away: true, ...x }; this.foes.push(q); return q; };
    f.waves = (f.f.call || []).map(([at, ...ids]) => ({ at, done: false, who: ids.map((id) => make(id, { hp: f.max * KIN * (ids.length > 1 ? 1 : 1.5) * (f.f.strong && !FOES[id].hand ? f.f.strong : 1), atk: f.f.atk * (ids.length > 1 ? 0.42 : 0.6), def: f.f.def * 0.7, spd: 0.85, curse: 0.08, call: null, big2: null, big: f.f.strong && ids.length < 2 ? ['slam', 'lock', 'twin'] : ['lock'], habit: null, boss: false, lord: false, rage: false, guard: true, parts: false }, { lord: f.i, gate: !!f.f.keys && !FOES[id].hand, ...(f.f.strong && ids.length < 2 ? { big: 7 } : {}) }).i) }));
    if (f.f.next) { const k = f.max / FOES[f.id].hp, a = f.f.atk / FOES[f.id].atk, n = FOES[f.f.next], g = make(f.f.next, { hp: n.hp * k, atk: n.atk * a }, { big: 6, form: f.i }); f.next = g.i; this.muster(g); }
  }
  kin(f) { return f.waves?.length ? this.foes.filter((x) => x.lord === f.i && x.hp > 0) : []; }
  // 体力がここまでへると、つぎの仲間がくる。それまでは たおれない
  floor(f) { const w = f.waves?.find((q) => !q.done && q.at < 1); return w ? Math.round(f.max * w.at) : 0; }
  enter(x) { x.away = false; x.hp = Math.max(0, x.max - this.mine[x.i] - this.theirs[x.i]); return x; }
  beckon(f, dt) {
    if (f.wait > 0) { f.wait -= dt; return; }
    const w = f.waves.find((q) => !q.done); if (!w || f.wind || f.stun > 0 || f.hp > Math.round(f.max * w.at) || this.kin(f).length) return;
    w.done = true; for (const i of w.who) { const x = this.enter(this.foes[i]); if (x.gate) x.act += 2.4; } f.big = Math.max(f.big, 5); f.act = Math.max(f.act, 1.6); this.push('call', { f: f.i, who: w.who, text: f.f.cry });
    const k = this.kin(f)[0]; if (k) { this.target = k.i; this.push('aim', { i: k.i }); } else this.bare(f);
  }
  // かばう仲間が みんな いなくなった
  bare(f) {
    this.target = f.i; this.push('aim', { i: f.i }); if (f.hp <= 0) return; if (f.wind) this.cancel(f, true); f.stun = Math.max(f.stun, 5.5); this.push('text', { text: 'まもりが くずれた！ いまだ！' });
    if (f.waves.every((w) => w.done) && f.f.big2 && !f.honki) { f.f = { ...f.f, big: f.f.big2 }; f.bigs = 0; this.push('phase', { f: f.i, n: 2 }); }
  }
  // つぎの姿へ。みんなの声がとどいて、仲間も立ち上がる
  change(f) {
    f.wind = null; f.stun = 0; for (const x of this.kin(f)) { x.hp = 0; this.push('beat', { f: x.i }); } const g = this.enter(this.foes[f.next]); g.wait = 1.2; this.rest = 4.2; this.target = g.i;
    for (const a of this.allies) if (!a.empty) { if (a.curse) this.push('clean', { a: a.i }); a.curse = false; a.down = false; a.hp = Math.max(a.hp, Math.min(a.max, Math.round(a.hp + a.max * 0.45))); a.gauge = clamp(a.gauge + 25, 0, 100); }
    this.push('form', { f: f.i, to: g.i });
  }
  push(type, d = {}) { this.ev.push({ type, ...d }); }
  slotOf(i) { return (((i + this.rot) % 6) + 6) % 6; }
  at(slot) { return this.allies[(((slot - this.rot) % 6) + 6) % 6]; }
  isFront(a) { return this.slotOf(a.i) < 3; }
  get front() { return FRONT.map((k) => this.at(k)); }
  get foe() { const t = this.foes[this.target]; return t?.hp > 0 && !t.rear ? t : this.foes.find((f) => f.hp > 0 && !f.rear) || this.foes.find((f) => f.hp > 0); }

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
    for (const f of this.foes) if (f.wind?.kind === 'still' && f.wind.max - f.wind.t > 0.9) { f.wind.moved = true; f.wind.t = Math.min(f.wind.t, 0.35); }   // 構えの出だしは、回している途中かもしれないので見のがす
    for (const f of this.foes) if (f.wind?.kind === 'sweep' && !f.wind.leapt) { if (f.wind.t <= f.wind.leap) { f.wind.leapt = true; this.push('leap', { f: f.i }); } else if (!f.wind.early) { f.wind.early = true; this.push('text', { text: 'まだ はやい！ ひれが来る瞬間に まわせ！' }); } }
    for (const f of this.foes) if (f.wind?.kind === 'order') { f.wind.spun += n; if (f.wind.spun * Math.sign(f.wind.need) >= Math.abs(f.wind.need)) { this.push('dodge', { text: '神託を、ときあかした！' }); this.cancel(f, true); } }
    for (const f of this.foes) if (f.wind?.kind === 'fog') { f.wind.spun += Math.abs(n); if (f.wind.spun >= 3) { this.push('dodge', { text: '霧を吹きはらった！' }); this.cancel(f, true); } }
    this.push('rotate', { n });
  }
  aim(i) { if (this.foes[i]?.hp > 0 && !this.foes[i].rear) { this.target = i; this.push('aim', { i }); return true; } return false; }

  // ---- 部位。羽を傷つけると風が弱まる。頭は大きく効くが、ふつうの攻撃は はずれやすく、羽でかくされると ねらえない
  hidden(f, k) { return !!f.parts && k === HEAD && f.veil > 0; }
  wings(f) { return f.parts ? [0, 2].filter((k) => f.parts[k].broken > 0).length : 0; }   // 傷ついている羽の数
  aimPart(k) { const f = this.foes.find((q) => q.parts && q.hp > 0); if (!f?.parts?.[k] || this.hidden(f, k)) return false; this.target = f.i; f.part = k; this.push('aim', { i: f.i, k }); return true; }
  // お腹（大ぶくろ）がふくらんでいる。この間だけ、お腹は大きく効いて傷つく
  swollen(f) { return !!f.parts && puffs(f.wind?.kind); }
  // いま ねらっている所が だめになった時の、つぎの所
  retarget(f) { const w = [0, 2].filter((k) => !f.parts[k].broken).sort((a, b) => f.parts[a].hp - f.parts[b].hp)[0]; f.part = w ?? (f.veil > 0 ? 0 : HEAD); this.push('aim', { i: f.i, k: f.part }); }
  veil(f, sec) { f.veil = sec; if (f.part === HEAD) this.retarget(f); this.push('part', { f: f.i, k: HEAD, state: 'hide' }); this.push('text', { text: kitOf(f).hide }); }
  unveil(f) { if (!(f.veil > 0)) return; f.veil = 0; f.hide = (f.honki ? 6 : 10) + this.rnd() * 3; this.push('part', { f: f.i, k: HEAD, state: 'open' }); }
  // 部位の傷。ともだちの攻撃でも同じ
  wound(f, k, n) {
    const p = f.parts[k]; if ((k === BELLY && !this.swollen(f)) || p.broken > 0 || f.hp <= 0 || !(n > 0)) return; p.hp = Math.max(0, p.hp - n); if (p.hp > 0) return;
    this.push('part', { f: f.i, k, state: 'break' });
    if (k === BELLY) { p.broken = TORN; this.push('text', { text: kitOf(f).belly }); this.cancel(f, true); f.stun = Math.max(f.stun, 7); }
    else if (k === HEAD) { p.broken = DAZE; this.push('text', { text: kitOf(f).daze }); if (f.wind) this.cancel(f, true); f.stun = Math.max(f.stun, 4); }
    else {
      p.broken = WING; this.unveil(f);
      if (this.wings(f) === 2) { for (const q of [0, 2]) f.parts[q].broken = 17; if (f.wind) this.cancel(f, true); f.stun = Math.max(f.stun, 8); this.push('part', { f: f.i, k: HEAD, state: 'fall' }); this.push('text', { text: kitOf(f).fall }); if (f.part !== HEAD) { f.part = HEAD; this.push('aim', { i: f.i, k: HEAD }); } return; }
      this.push('text', { text: kitOf(f).limb(kitOf(f).parts[k].name) }); if (f.wind?.kind === 'gale') f.wind.need = Math.round(f.wind.need * 0.7); if (f.wind?.hand === k) { this.push('dodge', { text: 'ふり上げた ひれが、とまった！' }); this.cancel(f, true); }
    }
    if (f.part === k) this.retarget(f);
  }
  tickParts(f, dt) {
    if (f.stuck && (f.stuck.t -= dt) <= 0) { f.stuck = null; this.push('part', { f: f.i, k: -1, state: 'free' }); }
    f.parts.forEach((p, k) => { if (p.broken > 0 && (p.broken -= dt) <= 0) { p.broken = 0; p.max = Math.round(p.max * 1.25); p.hp = p.max; this.push('part', { f: f.i, k, state: 'heal' }); if (k !== HEAD) this.push('text', { text: kitOf(f).mend[k === BELLY ? 1 : 0] }); } });
    if (f.veil > 0) { if ((f.veil -= dt) <= 0) { f.veil = 1e-6; this.unveil(f); } }
    else if (!f.wind && f.stun <= 0 && !this.wings(f) && !f.stuck && !f.parts[HEAD].broken && (f.hide -= dt) <= 0) this.veil(f, 7);   // 羽が傷ついている間は、かくせない
  }

  hurt(a, dmg, big) {
    if (a.down) return;
    if (a.shield > 0) dmg *= 0.45;
    dmg = Math.max(1, Math.round(dmg)); if (this.gentle) dmg = Math.min(dmg, Math.max(0, a.hp - Math.ceil(a.max * 0.3)));      // れんしゅうの戦いでは、たおれない
    a.hp = Math.max(0, a.hp - dmg); a.gauge = clamp(a.gauge + 6, 0, 100);
    this.push('hurt', { a: a.i, dmg, big });
    if (!a.hp) { a.down = true; a.cast = false; a.curse = false; this.push('down', { a: a.i }); }   // たおれたら、この戦いの間は起き上がらない
    if (this.allies.every((x) => x.down)) { if (!this.co || this.co.bench) return this.end('lose'); this.bench = true; for (const f of this.foes) f.wind = null; this.push('bench'); return; }   // ふたりの時は、ともだちが戦っている間は負けにならない
    if (a.down) { this.settle(); for (const f of this.foes) if (f.wind?.kind === 'lock' && this.alone && f.wind.slot === undefined) { const x = this.allies.find((q) => !q.down); Object.assign(f.wind, { unit: x.i, slot: this.slotOf(x.i) }); } }
  }
  hit(f, dmg, a, waza) {
    if (!f || f.hp <= 0 || f.rear) return;
    const k = f.part, head = f.parts && k === HEAD;
    if (head && !waza && f.stun <= 0 && this.rnd() < 0.4) { this.push('miss', { f: f.i, a: a.i, k }); return; }   // 頭は高い所にあって、ふつうの攻撃は はずれやすい
    dmg = Math.max(1, Math.round(dmg * (f.stun > 0 && (f.f.boss || f.waves?.length) ? 1.5 : 1) * (head ? 1.5 : k === BELLY ? (this.swollen(f) ? 1.6 : 0.6) : f.stuck && f.stuck.k === k ? 1.6 : f.parts?.[k].broken ? 0.7 : 1)));      // しぼんだヌシには、よく効く。もう傷ついた羽には、効きにくい
    if (this.ring) { if (f.fresh > 0) { dmg = Math.round(dmg * 1.5); if (!f.caught) { f.caught = true; this.push('caught', { f: f.i }); } } if (!waza && this.ring.cover(f)) dmg = Math.max(1, Math.round(dmg * 0.72)); }   // 入れかわりの すき・たて役の かばい
    if (f.f.habit === 'wall') { if (waza) { if (f.open <= 0) this.push('text', { text: '守りがくずれた！ いまだ！' }); f.open = 9; } else if (f.open <= 0) dmg = Math.max(1, Math.round(dmg * 0.45)); }
    if (this.kin(f).length) dmg = Math.max(1, Math.round(dmg * COVER)); const low = this.floor(f); if (low && dmg < f.max) dmg = Math.max(0, Math.min(dmg, f.hp - low));   // 仲間がかばう。つぎの仲間がくるまでは、ふんばる
    if (this.gentle === true) dmg = Math.min(dmg, Math.max(0, f.hp - Math.ceil(f.max * 0.35))); this.mine[f.i] += Math.min(f.hp, dmg); a.dealt = (a.dealt || 0) + Math.min(f.hp, dmg); f.hp = Math.max(0, f.hp - dmg); this.push('hit', { f: f.i, dmg, a: a.i, waza, k }); if (k === BELLY && f.hp > 0) this.wound(f, k, dmg);      // ふくらんだお腹がやぶれると、大風は止まる
    this.after(f, dmg); if (!f.hp) this.ring?.retarget();
    if (f.parts) { f.dealt[k] += dmg; if (k !== BELLY) this.wound(f, k, dmg); }
  }
  // 体力がへったあとの変わり目。自分の攻撃でも、ともだちの攻撃でも同じ
  after(f, dmg) {
    if (!f.hp && f.next !== undefined && this.foes[f.next].away) return this.change(f);
    if (!f.hp) {
      f.wind = null; this.push('beat', { f: f.i }); for (const x of this.kin(f)) { x.hp = 0; this.push('beat', { f: x.i }); }
      if (this.foes.every((x) => x.hp <= 0)) this.end('win'); else if (f.lord !== undefined) { const l = this.foes[f.lord], k = this.kin(l)[0]; if (!k) this.bare(l); else if (this.target === f.i) { this.target = k.i; this.push('aim', { i: k.i }); } }
    }
    else if (f.f.rage && !f.mad && f.hp < f.max * 0.4) { f.mad = true; this.push('text', { text: '暴走が、はげしくなった！' }); }
    else if (f.honki && f.phase < 2 && f.hp < f.max * [0.66, 0.33][f.phase]) { f.phase++; f.big = Math.min(f.big, 2); this.push('phase', { f: f.i, n: f.phase }); }
    if (f.hp && f.f.rise && !f.risen && f.hp <= f.max * f.f.rise) this.rear(f);
    if (f.hp && f.wind?.kind === 'charge' && (f.wind.spun += dmg) >= f.wind.need) { this.push('dodge', { text: '構えがくずれた！ いまだ！' }); this.cancel(f, true); f.chain = 0; f.stun = 4; }
    else if (f.hp && puffs(f.wind?.kind) && (f.wind.spun += dmg) >= f.wind.need) { this.push('dodge', { text: f.wind.kind === 'inhale' ? 'すいこみが とまった！ いまだ！' : 'ふくろがしぼんだ！ いまだ！' }); this.cancel(f, true); f.stun = 6; }
  }
  // 巨大ヌシが身をのりだす。手のしびれもとけて、大技がかわる
  rear(f) {
    f.risen = true; f.wind = f.stuck = null; f.stun = 0; f.veil = 0; f.parts?.forEach((p) => { p.broken = 0; p.hp = p.max; }); if (f.f.big2) { f.f = { ...f.f, big: f.f.big2 }; f.bigs = 0; }
    f.big = 4; f.act = 1.6; this.rest = Math.max(this.rest, 3.2); this.push('rear', { f: f.i, text: f.f.roar });
  }
  // たおれた子を、おき上がらせる（カグラホウオウのわざ。いま前にいる3体だけ）
  raise(a, v) { if (!a.down || a.empty || this.result) return false; Object.assign(a, { down: false, cast: false, curse: false, bound: 0, gauge: 0, act: 1.2, hp: Math.max(1, Math.round(a.max * v)) }); this.push('raise', { a: a.i }); return true; }
  heal(a, v) { if (a.down) return 0; const n = Math.min(a.max - a.hp, Math.max(1, Math.round(v))); a.hp += n; if (n) this.push('heal', { a: a.i, v: Math.max(1, Math.round(n)) }); return n; }
  end(r) { if (!this.result) { this.result = r; this.push('end', { result: r }); } }
  dmg(atk, def, pow = 1) { return Math.max(1, (atk * 1.5 - def * 0.7) * pow * (0.9 + this.rnd() * 0.2)); }

  allyAct(a) {
    const pw = (a.cheer > 0 ? 1.35 : 1) * (a.curse ? 0.6 : 1);
    if (a.u.role === 'heal') {
      const w = this.front.filter((x) => !x.down && x.hp < x.max * 0.75).sort((x, y) => x.hp / x.max - y.hp / y.max)[0];
      if (w) { this.push('cast', { a: a.i }); a.cured = (a.cured || 0) + this.heal(w, (5 + a.mag * 0.55) * pw); a.gauge = clamp(a.gauge + 7, 0, 100); return; }
    }
    if (a.u.role === 'cheer' && this.rnd() < 0.35) { this.push('cast', { a: a.i }); for (const x of this.front) if (!x.down) x.gauge = clamp(x.gauge + 8, 0, 100); return; }
    this.push('attack', { a: a.i, f: this.foe.i });
    this.hit(this.foe, this.dmg(a.atk, this.foe.f.def, pw), a); a.gauge = clamp(a.gauge + 7, 0, 100);
  }
  cancel(f, ok) { f.wind = null; f.light = 0; f.big = ((f.f.boss || f.f.rage) && f.hp < f.max * 0.4 ? 5 : 9) + this.rnd() * (f.f.boss ? 2 : 4);   // ヌシは弱ると、大技がふえる
    f.act = 1.6;
    if (f.honki) { f.big = [7, 5.6, 4.4][f.phase] + this.rnd() * 1.5; if (f.chain > 0) { f.chain--; f.big = 0.9; f.linked = true; } else { f.linked = false; f.chain = -1; } }   // 弱るほど、大技が つづけて来る
    else if (this.grade === 'easy') f.big += 3;
    if (ok) for (const x of this.front) if (!x.down) x.gauge = clamp(x.gauge + 12, 0, 100); }

  windUp(f) {
    let kind = f.f.big[f.bigs++ % f.f.big.length]; const tank = this.allies.find((x) => x.u.role === 'guard' && !x.down);
    if ((kind === 'slam' || kind === 'twin') && !tank) kind = 'lock'; if (kind === 'swap' && this.force(this.rot) < 2) kind = 'lock';
    if (f.honki && f.chain < 0) f.chain = f.phase;                             // 受けられる仲間がいなければ、受ける技は出さない
    if (kind === 'gale' && f.parts && (this.wings(f) === 2 || f.parts[BELLY].broken > 0)) kind = 'lock';   // 両方の羽か ふくろが傷ついていると、風をおこせない
    if (kind === 'press' && !tank) kind = 'sweep'; const hands = f.parts ? [0, 2].filter((k) => !f.parts[k].broken) : []; if ((kind === 'press' || kind === 'sweep') && !hands.length || kind === 'inhale' && f.parts?.[BELLY].broken > 0) kind = 'still';   // しびれた手や、とじた口では出せない
    this.unveil(f); const b = BIGS[kind], alive = this.front.filter((x) => !x.down);
    if (!alive.length) { f.big = 2; return; }
    const time = b.time * (this.grade === 'easy' ? 1.3 : f.honki && kind !== 'charge' && !puffs(kind) ? (f.linked ? 0.8 : 0.92) : 1);
    f.wind = { kind, t: time, max: time, spun: 0 };
    if (kind === 'order') f.wind.need = (this.rnd() < 0.5 ? -1 : 1) * (2 + (f.hp < f.max * 0.5 && this.rnd() < 0.5 ? 1 : 0)); if (kind === 'doom') f.wind.need = this.allies.filter((x) => !x.down).length > 3 ? 2 : 1;
    if (kind === 'charge') f.wind.need = Math.round(f.max * 0.055);
    if (kind === 'gale') f.wind.need = Math.round(f.max * (f.parts ? 0.11 : 0.12) * (1 - 0.3 * this.wings(f)));
    if (kind === 'inhale') f.wind.need = Math.round(f.max * 0.10);
    if (kind === 'press' || kind === 'sweep') { const k = hands.length > 1 ? (f.hand === 0 ? 2 : f.hand === 2 ? 0 : this.rnd() < 0.5 ? 0 : 2) : hands[0]; f.hand = f.wind.hand = k; if (kind === 'press') f.wind.slots = HAND[k]; else f.wind.leap = LEAP * (this.grade === 'easy' ? 1.4 : 1); }
    if (kind === 'lock' || kind === 'swap') { f.wind.unit = alive[Math.floor(this.rnd() * alive.length)].i; if (this.alone) f.wind.slot = this.slotOf(f.wind.unit); }   // ひとりだけの時は うしろへ下がれないので、印の場所から動けばよい
    if (kind === 'slam' || kind === 'twin') { f.wind.slot = this.drop(tank); f.wind.left = kind === 'twin' ? 1 : 0; }
    if (this.swollen(f) && !f.parts[BELLY].broken) f.parts[BELLY].hp = f.parts[BELLY].max;
    this.push('wind', { f: f.i, kind });
  }
  // おちてくる場所。たて役のいない前の枠から選ぶ
  drop(tank) { const k = this.slotOf(tank.i), free = FRONT.filter((q) => q !== k), full = free.filter((q) => !this.at(q).empty), c = full.length ? full : free; return c[Math.floor(this.rnd() * c.length)]; }
  strike(f) {
    const w = f.wind, pw = f.f.atk * (f.parts?.[HEAD].broken ? 0.75 : 1), weak = this.wings(f);
    this.push('strike', { f: f.i, kind: w.kind });
    let ok = false;
    if (w.kind === 'lock' || w.kind === 'swap') {
      const a = this.allies[w.unit];
      if (!this.isFront(a) || a.down || (w.slot !== undefined && this.slotOf(a.i) !== w.slot)) { ok = true; this.push('dodge', { text: 'うまくかわした！' }); } else this.hurt(a, this.dmg(pw, a.def, 2.6), true);
    } else if (w.kind === 'slam' || w.kind === 'twin') {
      const a = this.at(w.slot);
      if (a.down) ok = true;
      else if (a.u.role === 'guard') { ok = true; this.push('dodge', { text: `${a.u.name}が受けとめた！` }); this.hurt(a, this.dmg(pw, a.def, 0.7)); } else this.hurt(a, this.dmg(pw, a.def, 2.9), true);
      const tank = w.left > 0 && !this.result && this.allies.find((x) => x.u.role === 'guard' && !x.down);
      if (tank) { w.left--; w.slot = this.drop(tank); w.t = w.max = 2.7; this.push('text', { text: 'もう一回くるぞ！' }); return; }
    } else if (w.kind === 'press') {                           // 大きな手が、2つの枠をいちどに おしつぶす。影の中に たて役がいれば、みんなの分を受けとめる
      const under = w.slots.map((q) => this.at(q)).filter((a) => !a.down), g = under.find((a) => a.u.role === 'guard');
      if (g || !under.length) { ok = true; this.push('dodge', { text: g ? `${g.u.name}が受けとめた！ ひれが めりこんだ！ いまだ！` : 'ひれが、からぶりして めりこんだ！' }); if (g) this.hurt(g, this.dmg(pw, g.def, 0.8)); if (this.result) return; this.cancel(f, true); f.stuck = { k: w.hand, t: 6 }; f.act = 6; f.big = Math.max(f.big, 7); if (!this.co || f.part !== HEAD) { f.part = w.hand; this.push('aim', { i: f.i, k: w.hand }); } this.push('part', { f: f.i, k: w.hand, state: 'stuck' }); return; }
      for (const a of under) this.hurt(a, this.dmg(pw, a.def, 2.3), true);
    } else if (w.kind === 'sweep') {
      if (w.leapt) { ok = true; this.push('dodge', { text: '大きな ひれを、とびこえた！' }); } else for (const a of this.front) this.hurt(a, this.dmg(pw, a.def, 1.7), true);
    } else if (w.kind === 'inhale') {                          // すいこまれると、傷つくうえに、わざの光まで のまれる
      for (const a of this.front) { this.hurt(a, this.dmg(pw, a.def, 1.5), true); a.gauge = Math.round(a.gauge * 0.4); } this.push('text', { text: 'わざの光まで、のみこまれた！' });
    } else if (w.kind === 'still') {                           // 動いた時だけ、前衛みんなに きびしく入る
      if (!w.moved) { ok = true; this.push('dodge', { text: 'じっとたえて、見切った！' }); } else { this.push('text', { text: 'うごいた所を、ねらわれた！' }); for (const a of this.front) this.hurt(a, this.dmg(pw, a.def, 1.6), true); }
    } else if (w.kind === 'order') { this.push('text', { text: 'むきを、まちがえた！' }); for (const a of this.front) this.hurt(a, this.dmg(pw, a.def, 1.7), true);
    } else if (w.kind === 'doom') { this.push('text', { text: '鐘が、鳴ってしまった……！' }); for (const a of this.allies) if (!a.empty) this.hurt(a, this.dmg(pw, a.def, this.isFront(a) ? 2.1 : 1), true);
    } else if (w.kind === 'charge') { for (const a of this.front) this.hurt(a, this.dmg(pw, a.def, 2.1), true);
    } else if (w.kind === 'gale') {                            // 前衛みんなが吹きとばされ、輪が半回転する
      for (const a of this.front) this.hurt(a, this.dmg(pw, a.def, weak ? 1.0 : 1.7), true);
      if (weak) this.push('dodge', { text: '傷ついた羽では、輪をまわせない！' });
      else if (!this.result) { this.rotate(3); this.push('text', { text: '輪が吹きまわされた！' }); }
    } else { for (const a of this.front) if (!a.down) this.hurt(a, this.dmg(pw, a.def, 0.9), true); for (let n = GRIP(f.f); n > 0 && this.seal(f); n--); }
    this.cancel(f, ok);
  }

  // ---- ふたりで戦う。輪はそれぞれが持ち、敵の体力だけを分け合う。
  // あたえた分の合計（mine）をおたがいに伝えるので、伝わる順番が前後しても、同じ体力に落ち着く
  share(name) { if (this.co || this.result) return null; this.co = { name, bench: false }; for (const f of this.foes) if (f.hp > 0 || f.away) { f.hp = Math.round(f.hp * DUO); f.max = Math.round(f.max * DUO); } this.mine.fill(0); this.theirs.fill(0); for (const f of this.foes) if (f.parts) { for (const p of f.parts) { p.hp = Math.round(p.hp * DUO); p.max = Math.round(p.max * DUO); } f.dealt.fill(0); f.heard.fill(0); } return this.state(); }
  state() { const p = this.foes[0].parts; return { max: this.foes.map((f) => f.max), hp: this.foes.map((f) => f.hp), ...(this.foes.some((f) => f.away) || this.foes.length > 3 ? { w: this.foes.map((f) => (f.away ? 1 : 0)) } : {}), ...(p ? { p: p.map((q) => q.hp) } : {}) }; }
  adopt(snap, name) { this.co = { name, bench: false }; this.foes.forEach((f, i) => { f.max = snap.max[i]; f.hp = Math.min(f.max, snap.hp[i]); if (snap.w) f.away = !!snap.w[i]; if (f.parts) f.parts.forEach((p, k) => { p.max = Math.round(f.max * kitOf(f).hp[k]); p.hp = Math.min(p.max, snap.p?.[k] || p.max); }); if (f.honki) f.phase = f.hp < f.max * 0.33 ? 2 : f.hp < f.max * 0.66 ? 1 : 0; if (!f.hp && !f.away) this.push('beat', { f: i }); }); for (const f of this.foes) for (const w of f.waves || []) w.done = !this.foes[w.who[0]].away; const now = this.foes.find((f) => f.hp > 0 && f.lord !== undefined) || this.foes.find((f) => f.hp > 0); if (now) this.target = now.i; if (this.foes.every((f) => !f.hp)) this.end('win'); }
  // ともだちの報告。d: 敵ごとの、あたえた分の合計。bench: 隊がみんな たおれた
  hear(d, bench, parts) {
    if (!this.co || this.result) return; this.co.bench = bench;
    this.foes.forEach((f, i) => { const n = Math.min(f.max, d[i]) - this.theirs[i]; if (!(n > 0)) return; this.theirs[i] += n; if (f.hp <= 0) return; const v = Math.min(f.hp, n); f.hp -= v; this.push('mate', { f: i, dmg: v }); this.after(f, v); });
    const f = this.foes[0]; if (parts && f.parts && !this.result) parts.forEach((n, k) => { const v = n - f.heard[k]; if (v > 0) { f.heard[k] = n; if (k !== BELLY) this.wound(f, k, v); }   /* お腹がふくらむ時は、それぞれの画面で別 */ });
    if (bench && this.bench) this.end('lose');
  }
  cheerUp() { if (this.co && !this.result) this.combo = 4; }          // ともだちがわざを出した。すぐ続けると「合わせわざ」
  won() { if (this.result) return; for (const f of this.foes) f.away = false; for (const f of this.foes) if (f.hp > 0) { f.hp = 0; f.wind = null; this.push('beat', { f: f.i }); } this.end('win'); }
  // ともだちが抜けた。敵の体力をひとり分にもどして、つづける
  part() { if (!this.co) return; this.co = null; this.combo = 0; for (const f of this.foes) { f.max = Math.max(1, Math.round(f.max / DUO)); if (f.hp > 0) f.hp = Math.max(1, Math.round(f.hp / DUO)); if (f.parts) for (const p of f.parts) { p.max = Math.round(p.max / DUO); p.hp = p.broken > 0 ? 0 : Math.max(1, Math.round(p.hp / DUO)); } } if (this.bench) this.end('lose'); }

  tick(dt) {
    if (this.bench && !this.result) { this.time += dt; return; }
    this.combo = Math.max(0, this.combo - dt);
    if (!this.result) for (const a of this.front) if (!a.down) a.out = (a.out || 0) + dt;      // まえで戦った時間。けいけんの分けかたに使う
    if (this.result) return;
    this.time += dt; if (this.rest > 0) { this.rest -= dt; return; }          // 姿が変わる間は、だれも動かない
    for (const k of Object.keys(this.cool)) this.cool[k] = Math.max(0, this.cool[k] - dt);
    for (const a of this.allies) {
      const front = this.isFront(a);
      a.cheer = Math.max(0, a.cheer - dt); a.shield = Math.max(0, a.shield - dt); if (a.peak > 0 && (a.down || ((a.peak -= dt) <= 0 && !a.cast))) this.settleDown(a);
      if (a.down) continue;
      if (front) {
        a.gauge = clamp(a.gauge + dt * (a.curse ? 0 : a.pal ? 2 : 1), 0, 100);   // 相棒は、前でもわざの光がたまりやすい
        if (a.curse && (this.alone || a.soft)) { if ((a.bound = (a.bound || 0) + dt) > (this.alone ? 8 : SOFT)) { a.bound = 0; a.curse = false; this.push('clean', { a: a.i }); } }   // ひとりきりだと うしろへ回せないので、しばらくすると自然にとける
        if (a.curse) { a.poison = (a.poison || 0) + dt; if (a.poison > 2.5) { a.poison = 0; if (a.hp > 1) { a.hp = Math.max(1, a.hp - Math.ceil(a.max * 0.04)); this.push('ache', { a: a.i }); } } }
        if (this.sky('kouten')) a.hp = Math.min(a.max, a.hp + a.max * 0.02 * dt);   // 大地の息吹で、前の3体の傷が ふさがっていく
        a.act -= dt * a.u.spd * (a.curse ? 0.7 : 1) * (this.sky('enten') ? 1.25 : 1);   // 大暑の日ざしの下では、みんなの手が はやまる
        if (a.act <= 0) { a.act = 2.1 + this.rnd() * 0.3; this.allyAct(a); if (this.result) return; }
      } else {
        a.gauge = clamp(a.gauge + dt * (a.curse ? 1.5 : 4.5), 0, 100);
        if (!a.curse) a.hp = Math.min(a.max, a.hp + a.max * 0.022 * dt);
      }
    }
    this.ring?.tick(dt); if (this.vs) return;                   // 対戦（versus.js）の相手は、つながっている人が動かす
    for (const f of this.foes) {
      if (f.hp <= 0 || f.rear) continue;
      if (f.open > 0) { f.open -= dt; if (f.open <= 0 && f.f.habit === 'wall') this.push('text', { text: `${f.name}が、守りをかためた！` }); }
      if (f.parts) this.tickParts(f, dt); if (f.waves?.length) this.beckon(f, dt);
      if (f.stun > 0) { f.stun -= dt; continue; }
      if (f.wind) { f.wind.t -= dt; if (f.wind.kind === 'swap' && !f.wind.done && f.wind.t < f.wind.max * 0.55) { f.wind.done = true; const c = this.front.filter((x) => !x.down && x.i !== f.wind.unit); if (c.length) { f.wind.unit = c[Math.floor(this.rnd() * c.length)].i; f.wind.t = Math.max(f.wind.t, 2.3); this.push('swap', { f: f.i, a: f.wind.unit }); } } if (f.wind.t <= 0) this.strike(f); if (this.result) return; continue; }
      if (this.ring) f.big = this.ring.hot(f) ? 0 : 1; else f.big -= dt;
      if (f.big <= 0 && !this.foes.some((x) => x.wind)) { this.windUp(f); continue; }  // 予告は同時に1つまで
      f.act -= dt * f.f.spd * (f.honki ? 1 + 0.18 * f.phase : 1) * (this.sky('touten') ? 0.68 : 1);   // 大寒の風の中では、相手の手が にぶる
      if (f.act <= 0) {
        f.act = 2.0 + this.rnd() * 0.5; if (this.ring?.act(f)) continue;
        const pool = this.front.filter((x) => !x.down);          // 前衛には、いつも だれかがいる
        const guard = pool.find((x) => x.u.role === 'guard');
        const a = guard && this.rnd() < 0.4 ? guard : pool[Math.floor(this.rnd() * pool.length)];
        const h = f.f.habit, hits = h === 'wide' ? pool : h === 'rush' ? [a, pool.find((x) => x !== a) || a] : [a], pw = h === 'wide' ? 0.55 : h === 'rush' ? 0.68 : 1;
        for (const x of hits) { this.push('bite', { f: f.i, a: x.i }); this.hurt(x, this.dmg(f.f.atk * (f.parts?.[HEAD].broken ? 0.75 : 1), x.def, pw)); if (this.result) return; if (h === 'sap') x.gauge = Math.max(0, x.gauge - 20); }
        if (!a.down && !a.curse && this.rnd() < (h === 'seal' ? Math.max(0.3, f.f.curse) : f.f.curse * (GRIP(f.f) > 1 ? 0.4 : 0.15))) this.seal(f, a);
      }
    }
  }

  // ふういん。いちどに ふういんできる数は、相手の格で決まる（GRIP）。to がなければ、前の だれか
  seal(f, to) {
    const n = GRIP(f.f); if (this.allies.filter((a) => a.curse && !a.down).length >= n) return false; const l = this.front.filter((a) => !a.down && !a.curse), a = to || l[Math.floor(this.rnd() * l.length)]; if (!a) return false;
    a.curse = true; a.soft = n < 2; a.bound = 0; this.push('curse', { a: a.i }); return true;
  }
  ready(i) { const a = this.allies[i]; return !!a && !a.down && !a.curse && a.gauge >= 100 && !this.result; }
  can(i) { return this.ready(i) && this.isFront(this.allies[i]); }   // わざを出せるのは前衛だけ。後ろでためて、前に回して使う
  // わざの準備に入る。打つまでの間も戦いは進む。ふういんや大風で後ろへ回されても打てるが、たおれると出せない
  begin(i) { if (!this.can(i)) return false; this.allies[i].cast = true; return true; }
  casting(i) { const a = this.allies[i]; return !!a?.cast && !a.down && !this.result; }
  waza(i, score) {                                             // score: ミニゲームの出来 0〜1
    if (!this.can(i) && !this.casting(i)) return false;
    this.allies[i].cast = false;
    const a = this.allies[i], w = a.u.waza, duo = this.combo > 0, k = (0.55 + 0.45 * clamp(score, 0, 1)) * (duo ? 1.3 : 1);
    for (const f of this.foes) if (f.wind?.kind === 'doom' && ++f.wind.spun >= f.wind.need) { this.push('dodge', { text: '鐘のひびきを、うちけした！' }); this.cancel(f, true); f.stun = 4; }
    a.gauge = 0; this.push('waza', { a: i, name: w.name, good: score > 0.75, duo }); if (duo) this.combo = 0;
    if (w.kind === 'all') for (const f of this.foes) this.hit(f, this.dmg(a.mag, f.f.def, w.power * k), a, true);
    else if (w.kind === 'one') this.hit(this.foe, this.dmg(a.mag, this.foe.f.def, w.power * k), a, true);
    else if (w.kind === 'heal') { const up = w.raise ? this.front.filter((x) => this.raise(x, w.raise * (0.6 + 0.4 * k))) : []; for (const x of this.allies) if (!up.includes(x)) a.cured = (a.cured || 0) + this.heal(x, x.max * w.power * k * (0.85 + a.mag * 0.015)); }
    else if (w.kind === 'shield') for (const x of this.allies) x.shield = 5.4 + 8 * k * w.power + a.mag * 0.15;
    else for (const x of this.allies) { x.cheer = 4.8 + 10 * k + a.mag * 0.13; if (x !== a && !x.down) x.gauge = clamp(x.gauge + 25 * k, 0, 100); }
    return true;
  }
  // ---- 特別な姿。季節の品で、戦いの間だけ目ざめる。1体につき、ひと戦いに1回。PEAK 秒で もとにもどる
  canPeak(i) { const a = this.allies[i]; return !!a?.u?.peak && !a.peaked && !a.down && !this.result && this.isFront(a); }
  awake(i) {
    if (!this.canPeak(i)) return false; const a = this.allies[i], p = a.u.peak, r = Math.min(1, a.hp / a.max + 0.35);
    a.base = { u: a.u, form: a.form || 0, max: a.max, atk: a.atk, mag: a.mag, def: a.def }; a.peaked = true; a.peak = PEAK; if (a.curse) { a.curse = false; this.push('clean', { a: i }); }
    Object.assign(a, { u: { ...a.u, ...p, hp: a.u.hp, spd: a.u.spd * 1.12, peak: null }, form: 1, max: Math.round(a.max * p.hp), atk: a.atk * p.k, mag: a.mag * p.k, def: a.def * p.k, gauge: 100 }); a.hp = Math.max(1, Math.round(a.max * r));
    this.rest = Math.max(this.rest, 2.9); this.push('peak', { a: i, word: p.word, say: p.say }); return true;
  }
  settleDown(a) { const r = a.hp / a.max; Object.assign(a, a.base); a.base = null; a.peak = 0; a.hp = a.down ? 0 : Math.max(1, Math.round(a.max * r)); this.push('unpeak', { a: a.i }); }
  sky(id) { return this.allies.some((a) => a.peak > 0 && kind(a.id) === id && !a.down); }        // 大暑・大寒の空が出ている間
  // かいふう。ふういん（curse）された仲間を、うしろへ回してから、鍵を回してとく
  sealed(i) { const a = this.allies[i]; return !this.result && !!a?.curse && !a.down && !this.isFront(a); }
  unseal(i) {
    if (!this.sealed(i)) return false;
    this.allies[i].curse = false; this.push('clean', { a: i }); return true;
  }
  // 食べものを、えらんだ敵にあげる（えらばなければ、ねらっている敵）。1体に1回。大好物なら夢中になって、しばらく手が止まる
  eats(f) { return !!f && !f.away && !f.rear && f.hp > 0 && !f.love && !f.f.boss && !f.f.guard; }
  likes(f) { return !f || f.f.boss || f.f.guard ? null : LIKES[f.f.of || f.id] || null; }   // 大好物。食べない相手は null
  loves(f, food) { const k = this.likes(f); return !!k && (k === food || !!ITEMS[food]?.any); }      // ごちそう弁当は、だれでも大好物
  feed(food, f = this.foe) {
    if (this.result || !this.eats(f)) return false;
    const like = this.loves(f, food); f.love = like ? 1 : 0.35;
    if (!f.wind) f.stun = Math.max(f.stun || 0, like ? 3.5 : 1.2);
    this.push('feed', { f: f.i, food, like }); return true;
  }
  get love() { const o = {}; for (const f of this.foes) if (f.love) o[f.id] = Math.max(o[f.id] || 0, f.love); return o; }
  item(i, heal, rest = 6) {
    const a = this.allies[i];
    if (this.result || this.cool.item > 0 || !a || a.empty || a.down || a.hp >= a.max) return false;   // 道具は、うしろの仲間にもとどく
    this.heal(a, heal); this.cool.item = rest; return true;
  }
  // みんなに効く薬。たおれていない仲間ぜんいんへ
  tea(heal, rest = 9) {
    const hurt = this.allies.filter((a) => a && !a.empty && !a.down && a.hp < a.max); if (this.result || this.cool.item > 0 || !hurt.length) return false;
    for (const a of hurt) this.heal(a, heal); this.cool.item = rest; return true;
  }
}
