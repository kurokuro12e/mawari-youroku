// ミッションと、ピンどめした目的地。本編・寄り道・頼みごと・育てる を1つの一覧にして、どれにも「行く所」を付ける（画面は持たない）
// s.pin（えらんだミッションの名前）は あってもなくてもよい。無い時・おわった時は、本編にもどる
import { FOES, NPCS, QUEST, SHOP, SPAWNS, UNITS, wildLv } from './data.js';
import { MARKS, areaName } from './land.js';
import { GLINTS, lit } from './glints.js';
import { SPOTS, hides } from './seek.js';
import { RUINS, ruinOf } from './ruins.js';
import { FOLKS } from './folks.js';
import { FAMILY, onHome } from './homes.js';
import { active, progress } from './requests.js';
import { teamLv } from './rules.js';
import { onDeep, HOLE } from './deep.js';
import { GATE, canEnter, onTower } from './tower.js';
import { onKuro, PEOPLE } from './kuro.js';
import { PEOPLE as ISLERS } from './goshiki.js';
import { floorOf, onDun } from './dun.js';
import * as SL from './sea.js';
import * as St from './story.js';
import * as Side from './side.js';
import * as Warp from './warp.js';

const has = (s, id) => id in s.party.hp, ALL = [...NPCS, ...FOLKS, ...FAMILY, ...PEOPLE, ...ISLERS, ...Object.values(SL.LANDS).flatMap(SL.people)], spot = (o) => ({ x: o.x ?? o.route[0][0], z: o.z ?? o.route[0][1] });
const person = (id, who) => { const n = who?.(id) || ALL.find((q) => q.id === id); return n ? [spot(n)] : []; };
// 土地の名前と、その中の場所の名前
export const landName = (x) => (onDun(x) ? floorOf(x, 0).d.name : onTower(x) ? '六灯の塔' : onDeep(x) ? 'あわいの大空洞' : Warp.landOf(x)?.name || 'めぐり島');
export function placeName(o) { const l = landName(o.x), a = areaName(o.x, o.z).replace(/^塔 /, ''); if (onDun(o.x)) return a; return a === l || (l === 'めぐり島' && !a) ? l : `${l}・${a}`; }
// 地図にのる場所。塔や大空洞の中は、その入り口で しめす
export const outside = (o) => (onDun(o.x) ? { ...floorOf(o.x, o.z).d.door } : onDeep(o.x) ? { x: HOLE.x, z: HOLE.z } : onTower(o.x) ? { x: GATE.x, z: GATE.z } : { x: o.x, z: o.z });

// ---- 本編
export function mainGoal(s) {
  const tale = s.partner && St.goal(s); if (tale) return tale; const q = s.quest.orbs, b = s.quest.nushi.step;
  if (q.step === 0) return '長老トウジに会う（紫の丸屋根）'; if (q.step === 1) return q.got.length < 3 ? `赤い玉をさがす ${q.got.length}／3` : '長老トウジのもとへもどる';
  return b === 0 ? '長老トウジと話す' : b === 1 ? '六灯の塔をのぼり、大風のヌシをしずめる' : 'つぎの道をさがす';
}
export function mainSpots(s, who) {
  if (s.partner && St.goal(s)) { const q = St.current(s); return q?.who ? person(q.who, who) : St.stars(s).map(spot); }
  const q = s.quest.orbs; if (q.step === 1 && q.got.length < 3) return QUEST.orbs.filter((o) => !q.got.includes(o.id)).map(spot);
  return q.step < 2 || s.quest.nushi.step === 0 ? person('elder', who) : s.quest.nushi.step === 1 ? [spot(GATE)] : [];
}

// ---- 育てるのに ちょうどよい野。いまの隊のレベルに近い、ふつうの妖の所
export const plain = (d) => !d.guard && !d.boss && !d.lord && !d.titan && !d.season && !d.keeper && !d.rage && d.x !== undefined && !onTower(d.x) && !onDeep(d.x) && !onDun(d.x);
const live = (s, d) => plain(d) && (!d.late || s.quest.nushi.step >= 2) && (d.kuro === undefined || d.kuro === St.rustOff(s).indexOf(false)) && reach(s, d.x);
function reach(s, x) { const l = Warp.landOf(x); return !l || l.id === 'meguri' ? true : SL.LANDS[l.id] ? St.canSea(s, l.id) : onKuro(x) ? St.canKuro(s) : l.id === 'yoi' || St.canSail(s); }
export function ground(s, from) {                                // いまいる土地に 合う相手がいれば、そこを先に
  const lv = teamLv(s), here = from && Warp.landOf(from.x), cost = (d) => { const k = wildLv(d) - lv; return (k > 2 ? k * 2.5 : Math.abs(k + 1)) + (from && Warp.landOf(d.x) !== here ? 4 : 0); };
  return SPAWNS.filter((d) => live(s, d) && !d.when).sort((a, b) => cost(a) - cost(b) || (from ? dist(from, a) - dist(from, b) : 0))[0];
}
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), near = (l, from, n = 1) => (from ? [...l].sort((a, b) => dist(a, from) - dist(b, from)) : l).slice(0, n).map(spot);

// ---- 頼みごと: できたら頼んだ人、まだなら やる所
function askSpots(s, r, from, who) {
  if (progress(s, r) >= r.n) return person(r.npc, who); const wild = SPAWNS.filter((d) => live(s, d));
  if (r.kind === 'bring') return SHOP.includes(r.item) ? person('shop', who) : near(GLINTS.filter((g) => lit(s, g)), from); if (r.kind === 'beat') return near(wild.filter((d) => d.foes.includes(r.foe)), from, 3);
  if (r.kind === 'glint') return near(GLINTS.filter((g) => lit(s, g)), from, 3); if (r.kind === 'seek') return near(SPOTS.filter((o) => hides(s, o)), from, 3); if (r.kind === 'pet') return [{ x: 0, z: 3.4 }];
  if (r.kind === 'seen') return near(MARKS.filter((m) => m.id !== 'town' && !(s.seen || []).includes(m.id) && reach(s, m.x) && !RUINS.some((u) => u.id === m.id)), from, 3);
  return near(wild.filter((d) => UNITS[d.kind] && !has(s, d.kind) && !FOES[d.kind].rust), from, 3).concat(near(wild, from)).slice(0, 3);
}
const askHow = (s, r) => (progress(s, r) >= r.n ? 'できた！ 頼んだ人に 知らせよう' : r.kind === 'bring' ? `${r.goal}（道具屋で 買える）` : r.goal);

// ---- 一覧。key=ピンの名前、spots=行く所（近い順）
const mission = (o) => ({ ...o, place: o.spots[0] ? placeName(o.spots[0]) : '', land: o.spots[0] ? landName(o.spots[0].x) : '' });
export function list(s, from, who) {
  const out = [mission({ key: 'main', tag: '本編', title: s.partner ? St.CHAPTERS[St.chapter(s) - 1].title : 'はじまりの里', goal: mainGoal(s), spots: mainSpots(s, who) })]; if (!s.partner) return out;
  if (!St.forgot(s)) {
    for (const r of active(s)) out.push(mission({ key: `ask:${r.id}`, tag: 'たのみ', title: r.name, goal: askHow(s, r), ready: progress(s, r) >= r.n, count: [progress(s, r), r.n], spots: askSpots(s, r, from, who) }));
    if (St.chapter(s) >= 2) for (const t of Side.list(s)) if (t.open && !t.done) { const at = t.at.length ? t.at : [ruinOf(t.id)]; out.push(mission({ key: `side:${t.id}`, tag: '寄り道', title: t.title, goal: t.goal, spots: t.n === 0 ? person(at[0].id, who) : near(at, from, 3) })); }
  }
  const g = ground(s, from), lv = teamLv(s); if (g) out.push(mission({ key: 'train', tag: '育てる', title: '仲間を そだてる', goal: `${FOES[g.kind].name}（レベル${wildLv(g)}）たちと 戦う`, spots: [spot(g)] }));
  return out;
}
export const keyOf = (s) => (typeof s.pin === 'string' ? s.pin : 'main');
export function pinned(s, from, who) { const l = list(s, from, who), k = keyOf(s); return l.find((m) => m.key === k) || l[0]; }
export function pin(s, key) { if (!list(s).some((m) => m.key === key)) return false; if (key === 'main') delete s.pin; else s.pin = key; return true; }

// ---- 行き方。いまいる所から見て、つぎに むかう所の ひとこと（同じ土地なら空）
export function way(s, from, o) {
  if (!o) return ''; const a = outside(o), here = Warp.landOf(from.x), to = Warp.landOf(a.x);
  if (onDun(from.x)) { const f = floorOf(from.x, from.z), g = onDun(o.x) && floorOf(o.x, o.z); if (f.d.legend && !(f.d.legend in s.party.hp)) return '玉座へ 進もう'; if (f.d.legend && Math.hypot(o.x - f.d.door.x, o.z - f.d.door.z) < 12) return ''; return !g || g.d !== f.d ? `${f.d.name}の外へ 出よう` : g.i > f.i ? `${f.d.name}の おくへ 進もう` : ''; }
  if (onHome(from.x)) return '家の外へ 出よう'; if (onTower(from.x)) return onTower(o.x) ? '' : '塔の外へ 出よう'; if (onDeep(from.x)) return onDeep(o.x) ? '' : '大空洞の外へ 出よう';
  if (here !== to) { const gate = SL.LANDS[to?.id]?.gate, go = to?.ok(s) ? 'ワープか ' : ''; if (!gate) return `${go}船で ${to.name}へ`; return here.id === 'meguri' ? `${go}むすび扉で ${to.name}へ` : here.id === 'isle' || !go ? `${go}めぐり島の むすび扉で ${to.name}へ` : `ワープで ${to.name}へ`; }
  return onDun(o.x) ? `${floorOf(o.x, o.z).d.name}の おくへ` : onTower(o.x) ? (canEnter(s) ? '六灯の塔の中へ' : '') : onDeep(o.x) ? '金のひびから 大空洞へ' : '';
}
