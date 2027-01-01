// 島をこえたワープ。行ったことのある土地の、行ったことのある場所へ すぐ移動する。ここは「どこへ行けるか」だけ（画面は warpui.js）
// s.been（行った所の印）は あってもなくてもよい。前からの記録は、物語と名所の記録から おぎなう
import * as St from './story.js';
import * as SL from './sea.js';
import * as K from './kuro.js';
import * as Y from './yoigame.js';
import * as U from './deep.js';
import * as W from './tower.js';
import { onDun } from './dun.js';
import { MARKS } from './land.js';
import { onIsle } from './isle.js';
import { LORDS, RUINS, TOWN_START } from './warpdata.js';

// 海の地図での 置き場所 [横%, 縦%, 大きさ%]。船着き場は南なので、島々は南の海にならぶ
export const CHART = { meguri: [50, 20.5, 50], hono: [13.5, 26, 24], yuki: [86.5, 26, 24], hoshi: [50, 51, 25], isle: [82, 56, 31], kaze: [17.5, 56, 29], kuro: [18, 85, 27], yoi: [84, 84, 19] };
const IDX = Object.fromEntries(St.STEPS.map((q, i) => [q.id, i])), past = (s, id) => St.index(s) > IDX[id];
const away = (id, name, x, z, rot = Math.PI) => ({ id, name, x, z, rot });
// 名所の前に立つ。大きな物は、すこし はなれて
const front = (m) => away(m.id, m.name, m.x, m.z + ({ tower: 13, lake: 20 }[m.id] || (RUINS.some((u) => u.id === m.id) ? 13 : 9)));
const real = (m) => ({ ...front(m), mark: true, px: m.x, pz: m.z });
const marks = (isle) => MARKS.filter((m) => !!m.isle === isle).map((m) => (m.id === 'town' ? { id: 'town', name: m.name, ...TOWN_START } : m.id === 'port2' ? { ...away(m.id, m.name, m.x, 53), mark: true } : real(m)));
// 土地。on=いまいるか ok=行ったことがあるか（物語で とじている間は 出さない）
export const LANDS = [
  { id: 'meguri', name: 'めぐり島', sub: 'はじまりの里と、そよぎ野', on: (x) => !LANDS.some((l) => l.id !== 'meguri' && l.on(x)), ok: () => true, stops: marks(false) },
  { id: 'isle', name: '五彩の島', sub: '五つの色の森', on: onIsle, ok: (s) => St.canSail(s) && ((s.seen || []).some((k) => MARKS.some((m) => m.isle && m.id === k)) || past(s, 'c3-b')), stops: marks(true) },
  { id: 'yoi', name: '宵あかり島', sub: '夜の あそび場', on: Y.onYoi, ok: (s) => !!Y.book(s).seen, stops: [{ ...away('yoi', '桟橋', Y.YX, Y.START.z), first: true }, away('yoi:hiroba', '宵あかり広場', Y.YX, 12)] },
  { id: 'kuro', name: 'くろがね島', sub: '鍵打ちの村', on: K.onKuro, ok: (s) => past(s, 'c2-p'), stops: [{ ...away('kuro:hama', 'くろがねの浜', K.KX, K.START.z), first: true }, { ...away('kuro:mura', 'くろがね村', K.KX, 13), by: 'c2-x' }, { ...away('kuro:himuro', '氷室の丘', K.KX - 12, -1, -Math.PI / 2), by: 'c2-d' }, away('kuro:yagura', '火の見の丘', K.KX + 12, -1, Math.PI / 2), away('kuro:tatara', 'たたら場', K.KX + 0.4, -18)] },
  ...Object.values(SL.LANDS).map((l) => ({ id: l.id, name: l.name, sub: l.sub, on: (x) => SL.landAt(x) === l, ok: (s) => St.canSea(s, l.id) && past(s, l.came), stops: [{ ...away(l.id, l.area(SL.START.x, SL.START.z), l.x + SL.START.x, SL.START.z), first: true }, ...l.stops.map(([id, name, x, z, rot, by]) => ({ ...away(`${l.id}:${id}`, name, l.x + x, z, rot), by }))] })),
];
export const landOf = (x) => LANDS.find((l) => l.on(x));
const been = (s, id) => (s.been || []).includes(id);
// 歩いている時に呼ぶ。新しく着いた所を おぼえる（名所は s.seen のほうに のこる）
export function visit(s, p) {
  if (W.onTower(p.x) || U.onDeep(p.x) || onDun(p.x)) return null; const l = landOf(p.x); if (!l || l.id === 'meguri' || l.id === 'isle') return null;
  for (const q of l.stops) if (!been(s, q.id) && (q.first || Math.hypot(q.x - p.x, q.z - p.z) < 7.5)) { (s.been ??= []).push(q.id); return q; } return null;
}
export const canGo = (s, l, q) => (q.mark ? (s.seen || []).includes(q.id) : q.id === 'town' || q.first ? true : been(s, q.id) || (!!q.by && past(s, q.by)));       // by=この場面のあとなら、もう通っている
// 画面に出す一覧。見えない所は「？？？」。まだ気配だけの遺跡は 出さない
export function list(s, p, goals = []) {
  const now = W.onTower(p.x) || U.onDeep(p.x) || onDun(p.x) ? null : landOf(p.x), out = [];
  for (const l of LANDS) {
    const here = l === now; if (!here && !(l.ok(s) || been(s, l.id))) continue;
    const g = goals.filter((o) => l.on(o.x)), stops = l.stops.filter((q) => canGo(s, l, q) || !LORDS(s, q.id)).map((q) => ({ ...q, open: canGo(s, l, q), goal: false }));
    for (const o of g) { const c = stops.filter((q) => q.open).sort((a, b) => Math.hypot(a.x - o.x, a.z - o.z) - Math.hypot(b.x - o.x, b.z - o.z))[0]; if (c) c.goal = true; }
    out.push({ id: l.id, knot: !!SL.LANDS[l.id]?.gate, rust: l.id === 'kuro' && !St.rustOff(s)[2], name: l.name, sub: l.sub, here, goal: g.length > 0, stops, got: stops.filter((q) => q.open).length });
  }
  return out;
}
