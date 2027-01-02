// 画面に関係しない決まりごと（お金・道具・クエスト）。すべて { ok, msg } を返す
import { perk as rankPerk } from './rank.js';
import { boost, shinePow } from './money.js';
import { GRADES } from './honki.js';
import { opens, trusts, wakes } from './story.js';
import { grown, ITEMS, INN_PRICE, QUEST, NUSHI, STARTERS, UNITS, FOES, KEYS, LEGENDS, RANKS, TITANS, kind, nth } from './data.js';

export const START = { x: 0, z: 9.5, rot: Math.PI };

// 鍵を持つ仲間は party.hp に体力の割合で入る（鍵＝約束の証。1体に1本）。order は輪に通した6本の順
// はじめは誰もいない（輪の6枠は null）。長老から相棒を1体もらい、旅で出会った妖で枠をうめていく
const FILL = [1, 0, 2, 4, 3, 5];                                // あいた枠をうめる順: 前の真ん中から
// いまの姿。form は進化した回数（0=はじめの姿）
export const formOf = (s, id) => s.party.form[id] || 0;
export function unitOf(s, id) { const u = UNITS[id], f = formOf(s, id); return f ? { ...u, ...u.evo[f - 1] } : u; }
export const nextForm = (s, id) => UNITS[id].evo?.[formOf(s, id)] || null;
export const readyToEvolve = (s) => Object.keys(s.party.hp).find((id) => lvOf(s, id) >= (nextForm(s, id)?.lv ?? Infinity)) || null;
export function evolve(s, id) {                                 // 1段ずつ。レベルが足りなければ何も変えない
  const n = nextForm(s, id); if (!(id in s.party.hp) || !n || lvOf(s, id) < n.lv) return { ok: false };
  const from = unitOf(s, id); s.party.form[id] = formOf(s, id) + 1; s.party.hp[id] = 1; return { ok: true, from, to: unitOf(s, id) };
}
// 同じ妖の、ぜんぶの子（仲間になった順）。bodies.length が、いま何体いるか
export const bodies = (s, id) => Object.keys(s.party.hp).filter((k) => kind(k) === kind(id)).sort((a, b) => nth(a) - nth(b));
export const MOST = 9;                                           // 1つの妖は、9体まで
export const teamSize = (s) => s.party.order.filter(Boolean).length;
export function join(s, id, lv = teamLv(s)) {                                   // 仲間になる。枠があいていれば、そのまま隊に入る
  if (!(id in UNITS) || id in s.party.hp) return null;
  s.party.xp[id] = needExp(lv - 1); s.party.hp[id] = 1; const k = FILL.find((i) => !s.party.order[i]);   // 野の妖は出会った時のレベル、レジェンドは1、相棒の候補は隊の平均で加わる
  if (k !== undefined) s.party.order[k] = id;
  return { placed: k !== undefined };
}
export function chooseStarter(s, id) {                          // 一度だけ
  if (s.partner || !(id in STARTERS)) return { ok: false, msg: '相棒は、もう決まっています。' };
  s.partner = id; s.lesson ??= 0; join(s, id); return { ok: true, msg: `${UNITS[id].name}が相棒になった！` };
}

export function newState() {
  return {
    v: 12, name: '', partner: null, gold: 60, lesson: 0,
    items: { kizu: 3 }, equip: { weapon: null, armor: null, charm: null },
    quest: { orbs: { step: 0, got: [], claimed: false }, nushi: { step: 0, claimed: false } },
    party: { order: [null, null, null, null, null, null], hp: {}, met: {}, form: {}, xp: {} }, wins: 0,
    pos: { ...START }, sound: 0.8, time: 0,
  };
}

export const count = (s, id) => s.items[id] || 0;
export function add(s, id, n = 1) {
  s.items[id] = Math.min(99, count(s, id) + n);
  if (s.items[id] <= 0) delete s.items[id];
}

// ランクの力と、かざり・まねき狸の力の合計
export const perk = (s, k) => rankPerk(s, k) + boost(s, k);
// 輪につけた飾りの合計。隊みんなに効く
export function stats(s) {
  let atk = 0, def = 0;
  for (const id of Object.values(s.equip)) if (id) { atk += ITEMS[id].atk || 0; def += ITEMS[id].def || 0; }
  return { atk, def };
}

export { buy } from './money.js';

// who をえらばなければ、いちばん弱っている子に
export function use(s, id, who) {
  const it = ITEMS[id];
  if (it?.kind !== 'use' || !count(s, id)) return { ok: false, msg: 'つかえません。' };
  if (it.all) {
    const hurt = keysOf(s).filter((k) => s.party.hp[k] < 1); if (!hurt.length) return { ok: false, msg: 'みんな元気です。' };
    for (const k of hurt) s.party.hp[k] = Math.min(1, s.party.hp[k] + it.heal / unitStats(s, k).max); add(s, id, -1); return { ok: true, msg: `${hurt.length}体の仲間が元気になった！` };
  }
  const weak = keysOf(s).filter((k) => s.party.hp[k] < 1 && (!who || k === who)).sort((a, b) => s.party.hp[a] - s.party.hp[b])[0];
  if (!weak) return { ok: false, msg: who ? 'その子は元気です。' : 'みんな元気です。' };
  s.party.hp[weak] = Math.min(1, s.party.hp[weak] + it.heal / unitStats(s, weak).max);
  add(s, id, -1);
  return { ok: true, msg: `${unitOf(s, weak).name}が元気になった！` };
}

// 同じものをもう一度えらぶと外す。品物は持ち物に残し、数は変えない
export function equip(s, id) {
  const it = ITEMS[id];
  if (!it || !(it.kind in s.equip) || !count(s, id)) return { ok: false, msg: 'そうびできません。' };
  const on = s.equip[it.kind] !== id;
  s.equip[it.kind] = on ? id : null;
  return { ok: true, msg: on ? `${it.name}を輪につけた！` : `${it.name}をはずした。` };
}

export function rest(s) {
  if (s.gold < INN_PRICE) return { ok: false, msg: 'お金が足りません。' };
  s.gold -= INN_PRICE;
  healParty(s);
  return { ok: true, msg: 'ぐっすりねむった！ みんな元気いっぱい！' };
}

export function accept(s) {
  const q = s.quest.orbs;
  if (q.step !== 0) return { ok: false };
  q.step = 1;
  return { ok: true, msg: `「${QUEST.name}」を引き受けた！` };
}

export function pickOrb(s, id) {
  const q = s.quest.orbs;
  if (q.step !== 1 || q.got.includes(id) || !QUEST.orbs.some((o) => o.id === id)) return { ok: false };
  q.got.push(id);
  return { ok: true, msg: `赤い玉を見つけた！（${q.got.length}／3）` };
}

// 報酬は一度きり。claimed を先に立ててから渡す
export function claim(s) {
  const q = s.quest.orbs;
  if (q.claimed || q.step !== 1 || q.got.length < QUEST.orbs.length) return { ok: false };
  q.claimed = true;
  q.step = 2;
  const r = QUEST.reward;
  s.gold += r.gold;
  add(s, r.item);
  return { ok: true, up: [], msg: `${r.gold}ゴールドと「${ITEMS[r.item].name}」をもらった！` };
}

// 第一章の章ボス。玉さがしのあとに引き受け、勝つと一度だけ報酬を渡す
export function acceptNushi(s) {
  if (s.quest.orbs.step !== 2 || s.quest.nushi.step !== 0) return { ok: false };
  s.quest.nushi.step = 1;
  return { ok: true, msg: `「${NUSHI.name}をしずめる」を引き受けた！` };
}
export function claimNushi(s) {
  const q = s.quest.nushi, r = NUSHI.reward;
  if (q.claimed || q.step !== 1) return { ok: false };
  q.claimed = true; q.step = 2;
  s.gold += r.gold; add(s, r.item);
  return { ok: true, up: [], msg: `${r.gold}ゴールドと「${ITEMS[r.item].name}」を手に入れた！` };
}

// ---- 成長と戦闘のあと
export const needExp = (lv) => 5 * lv * (lv + 1);              // 次のレベルに必要な合計
// 戦いでもらえる経験値を、相手のレベルで すこし へらす。必要な量（needExp）は変えないので、前からの日記の レベルは そのまま
export const pace = (lv) => { const P = [[1, 0.72], [5, 0.5], [9, 0.46], [13, 0.44], [20, 0.38], [60, 0.36]], x = Math.max(1, Math.min(60, lv || 1)), i = Math.max(1, P.findIndex(([l]) => l >= x)), [a, p] = P[i - 1], [b, q] = P[i]; return p + (q - p) * (x - a) / (b - a); };
// 今のレベルの中で、つぎまでどれだけ進んだか（0〜1）
export const expRate = (lv, exp) => Math.max(0, Math.min(1, (exp - needExp(lv - 1)) / (needExp(lv) - needExp(lv - 1))));
// レベルは妖ごと。party.xp[id] に、その子がためた経験値の合計が入る
export const xpOf = (s, id) => s.party.xp[id] || 0;
export const levelAt = (xp) => { let n = 1; while (n < 99 && xp >= needExp(n)) n++; return n; };
export const lvOf = (s, id) => levelAt(xpOf(s, id));
export const teamLv = (s) => { const t = s.party.order.filter(Boolean); return t.length ? Math.max(1, Math.floor(t.reduce((a, id) => a + lvOf(s, id), 0) / t.length)) : 1; };
export function setLv(s, n, id) { for (const k of id ? [id] : Object.keys(s.party.hp)) s.party.xp[k] = needExp(n - 1); }   // 確認用
export const upText = (s, up) => (up.length > 2 ? '妖たちのレベルが上がった！' : up.map((id) => `${unitOf(s, id).name}はレベル${lvOf(s, id)}に上がった！`).join(' '));
export function healParty(s) { for (const k of Object.keys(s.party.hp)) s.party.hp[k] = 1; }
// share[id]: 1ふつう。戦闘では、まえに長く出ていた子ほど多くもらい、レベルに差がつく
export function gainExp(s, n, share = {}) {
  const up = [];                                                 // 隊の6体は全部、ひかえは3分の1もらう。上がった子は元気になる
  for (const id of keysOf(s)) { const a = lvOf(s, id); s.party.xp[id] = xpOf(s, id) + (s.party.order.includes(id) ? Math.round(n * (share[id] ?? 1)) : Math.floor(n / (perk(s, 'back') ? 2 : 3))); if (lvOf(s, id) > a) { up.push(id); s.party.hp[id] = 1; } }
  return up;
}
export function unitStats(s, id) {
  const u = unitOf(s, id), k = (u.k || 1) * shinePow(s, kind(id)), n = lvOf(s, id) - 1, b = stats(s);
  return { rank: u.rank, max: Math.round((u.hp + u.hpUp * n) * k * (id === s.partner ? 1.3 : 1) * (1 + perk(s, 'guard'))), atk: (u.atk + u.atkUp * n) * k + b.atk, mag: (u.mag + u.magUp * n) * k + b.atk, spd: u.spd * 20, def: (u.def + u.defUp * n) * k + b.def };
}
export function battleParty(s) {
  return s.party.order.map((id) => { if (!id) return null; const t = unitStats(s, id); return { id, u: unitOf(s, id), form: formOf(s, id), ...t, warm: perk(s, 'light'), pal: id === s.partner, hp: Math.max(1, Math.round(t.max * s.party.hp[id])) }; });
}
// allies: 戦闘が終わったときの [{id, hp, max}]。1つの戦闘につき一度だけ呼ぶ（token で二重取得を防ぐ）
export function finishBattle(s, { result, allies, foes, order, token, love = {}, lv = null, grade = 'usual', help = false, gain = 1 }, rnd = Math.random) {
  if (token.used) return { ok: false };
  token.used = true;
  if (order) s.party.order = [...order];
  if (result === 'lose') {
    const lost = Math.floor(s.gold * 0.1);
    s.gold -= lost; healParty(s);
    return { ok: true, lost };
  }
  for (const a of allies) if (!a.empty) s.party.hp[a.id] = Math.max(0.3, a.hp / a.max);   // 戦いが終わると、たおれた子も起き上がる
  if (result !== 'win') return { ok: true };
  let gold = 0, exp = 0; const drops = [];
  for (const id of foes) { const f = grown(id, FOES[id].guard || FOES[id].boss ? null : lv); gold += f.gold; exp += f.exp * pace(f.lv); if (rnd() < f.drop[1] * gain) { drops.push(f.drop[0]); add(s, f.drop[0]); } }
  const q = GRADES[grade]; gold = Math.round(gold * q.gain * gain * (1 + perk(s, 'gold'))); exp = Math.round(exp * q.gain * gain * (1 + perk(s, 'exp'))); s.gold += gold; s.wins++;
  if (grade === 'honki' && !help) for (const id of foes) { s.honki ??= {}; s.honki[id] = (s.honki[id] || 0) + 1; }
  const all = Math.max(1e-6, ...allies.map((a) => a.out || 0)), share = Object.fromEntries(allies.filter((a) => !a.empty).map((a) => [a.id, all > 1e-3 ? 0.9 + 0.35 * (a.out || 0) / all : 1]));
  const up = gainExp(s, exp, share), friend = help ? null : befriend(s, foes, rnd, love, lv, q.heart * (1 + perk(s, 'heart')));      // help: 自分の物語では まだ会えない相手の、てつだい
  return { ok: true, gold, exp, drops, friend, up };
}
// 組がそろって遺跡がめざめ、まだ仲間になっていない大将たち。遺跡で戦って勝つまで仲間にならない。セーブには持たず、鍵の数から決める
export const waiting = (s) => LEGENDS.filter((l) => !(l.id in s.party.hp) && wakes(s, l.id)).map((l) => l.id);
// めざめた大将。仲間になったあとも、遺跡で何度でも戦える
export const risen = (s) => LEGENDS.filter((l) => wakes(s, l.id)).map((l) => l.id);
export const legendGot = (s, l = LEGENDS[0]) => l.need.filter((id) => id in s.party.hp).length;

// 前にも戦ったことのある、名所の主・大将・ヌシか。再戦では強さを選べる
export const rematch = (s, id) => !!(s.fought?.[id] || s.party.met[id] || id in s.party.hp || (id === 'kazenushi' && s.quest.nushi.claimed));
export const honkiWins = (s, id) => s.honki?.[id] || 0;

// 巨大ヌシをしずめたごほうび。1体につき、1度だけ
export function claimTitan(s, id) {
  const q = TITANS[id]; s.titans ??= {}; if (!q || s.titans[id]) return { ok: false };
  s.titans[id] = true; s.gold += q.gold; add(s, q.item); return { ok: true, up: [], msg: `${q.gold}ゴールドと「${ITEMS[q.item].name}」を手に入れた！` };
}

// ---- 鍵と約束
export const SORTS = { lv: 'レベル', rank: 'ランク', name: 'なまえ', got: '手に入れた順' };
// 仲間のならび。s.sort = [ならべ方, 逆か]。party.hp は仲間になった順に入っている
export function sorted(s, ids = keysOf(s)) {
  const [by, back] = SORTS[s.sort?.[0]] ? s.sort : ['got', false], got = Object.keys(s.party.hp), at = (id) => got.indexOf(id), lv = (a, b) => lvOf(s, b) - lvOf(s, a), rank = (a, b) => RANKS.indexOf(unitOf(s, b).rank) - RANKS.indexOf(unitOf(s, a).rank);
  const f = { lv: (a, b) => lv(a, b) || rank(a, b), rank: (a, b) => rank(a, b) || lv(a, b), name: (a, b) => unitOf(s, a).name.localeCompare(unitOf(s, b).name, 'ja'), got: () => 0 }[by];
  const out = [...ids].sort((a, b) => f(a, b) || at(a) - at(b)); return back ? out.reverse() : out;
}
export const kindsOf = (s) => Object.keys(KEYS).filter((k) => k in s.party.hp);   // 仲間になった妖の種類
export const keysOf = (s) => kindsOf(s).flatMap((k) => bodies(s, k));            // 仲間ぜんぶ。同じ妖の子も、ひとりずつ
// 勝ったあと、たおした相手とだけ 心が通うことがある。勝った数と大好物で上がり、SURE 回目には必ず。鍵は1体に1本だけ。
// 名所の主（A）とレジェンド（SS）は1回の戦いが長いので、勝つたびに上がる分が大きい
const WARM = { E: 0.16, D: 0.12, C: 0.09, B: 0.06, A: 0.14, SS: 0.08 };
export const SURE = 12;
export const chance = (id, met, love = 0, lv = 0) => (met >= SURE ? 1 : (WARM[FOES[id].rank] ?? 0.05) * (lv > 12 ? 0.5 : 1) + (FOES[id].guard ? 0.035 : 0.015) * (met - 1) + 0.25 * love);
// 同じ妖を、もう1体むかえる時のなりやすさ。1体ふえるごとに半分になる。勝った数では上がらず、「何回目には必ず」もない
export const again = (id, have, love = 0, lv = 0) => (have >= MOST ? 0 : chance(id, 1, love, lv) * 0.5 ** have);
function befriend(s, foes, rnd, love, lv, heart = 1) {
  for (const k of new Set([...foes].sort((a, b) => (love[b] || 0) - (love[a] || 0)))) {
    const f = FOES[k], id = f.of || k;                           // 進化した姿の野の妖は、その姿のまま仲間になる   // 食べものをもらった妖から先に
    if (f.boss || !UNITS[id]?.friend) continue; const have = bodies(s, id).length;
    if (f.guard && !f.lord && !opens(s, id)) continue;                         // 名所の主は、その章に入ってから鍵をかわす
    if (have) {
      if (rnd() >= again(k, have, love[k], lv) * heart) continue; let n = 2; while (`${id}~${n}` in s.party.hp) n++; const me = `${id}~${n}`;
      join(s, me, FOES[id].lord ? 1 : FOES[id].guard ? FOES[id].lv : lv || undefined); if (f.form) s.party.form[me] = f.form; return me;
    }
    const met = s.party.met[id] = (s.party.met[id] || 0) + 1;
    if (f.lord && !trusts(s, id)) continue;                                    // レジェンドは、物語で力をしめし、隊が育ってから
    if (rnd() < chance(k, met, love[k], lv) * (met >= SURE ? 1 : heart)) { join(s, id, FOES[id].lord ? 1 : FOES[id].guard ? FOES[id].lv : lv || undefined); if (f.form) s.party.form[id] = f.form; return id; }   // レジェンドはレベル1から
  }
  return null;
}
// 輪の鍵を入れかえる。out の場所に put が入る。どちらも輪にあれば、場所を交換
export function swapKey(s, put, out) {
  const o = s.party.order, a = o.indexOf(put), b = o.indexOf(out);
  if (b < 0 || put === out || !(put in s.party.hp)) return { ok: false, msg: '入れかえできません。' };
  o[b] = put; if (a >= 0) o[a] = out;
  return { ok: true, msg: a >= 0 ? '輪の順をかえた！' : `${KEYS[put].name}を輪に通した！` };
}
// 輪の枠（0〜5）へ置く。あいた枠にも置ける。すでに輪にいる子どうしは場所を交換
export function placeKey(s, id, slot) {
  const o = s.party.order, a = o.indexOf(id), was = o[slot];
  if (!(id in s.party.hp) || !(slot >= 0 && slot < 6) || was === id) return { ok: false, msg: '入れかえできません。' };
  const next = [...o]; next[slot] = id; if (a >= 0) next[a] = was; if (!next.slice(0, 3).some(Boolean)) return { ok: false, msg: '前には、だれか1体は いなければなりません。' };
  o[slot] = id; if (a >= 0) o[a] = was;
  return { ok: true, msg: a >= 0 ? '輪の順をかえた！' : `${unitOf(s, id).name}を隊に入れた！` };
}
