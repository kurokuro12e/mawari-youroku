// 章ごとに船でわたる島。場所・地形・住人・野の妖・島の強者「輪守（わもり）」の決まりだけ（画面を持たず、テストからも使う）。見た目は seaview.js
// 島ごとの中身は lands/*.js。ここは、どの島にも共通の 地面・当たり・しらべる所の計算
import { kaze } from './lands/kaze.js';
import { hono } from './lands/hono.js';
import { yuki } from './lands/yuki.js';
import { hoshi } from './lands/hoshi.js';
import { BOX, widen } from './wide.js';
export { BOX };

export const LANDS = { kaze, hono, yuki, hoshi }; for (const l of Object.values(LANDS)) widen(l);
export const SEA = -0.7, DECK = -0.05, PIER = { z0: 41, z1: 58 }, START = { x: 0, z: 53, rot: Math.PI };
export const landAt = (x) => { if (x > -3200) return null; for (const l of Object.values(LANDS)) if (Math.abs(x - l.x) < 240) return l; return null; };
export const onSea = (x) => x < -3200 && !!landAt(x), at = (id, x, z) => ({ x: LANDS[id].x + x, z });
const lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const turned = (x, z, r, a, b) => [x + a * Math.cos(r) + b * Math.sin(r), z - a * Math.sin(r) + b * Math.cos(r)];

// 岸からの距離（正=陸）。島ごとに、大きさと でこぼこが ちがう
export function core(l, x, z) { const [rx, rz] = l.size, [a, p, b, q] = l.wave, u = x / rx, v = (z + 1) / rz, t = Math.atan2(v, u); return (1 + a * Math.sin(3 * t + p) + b * Math.sin(5 * t + q) + 0.014 * Math.sin(9 * t) - Math.hypot(u, v)) * rx; }
// 外まわりの ふくらみを、なめらかに つなげた岸（seaview.js の海の色の計算と 同じ式）
export const SOFT = 12;
export const lobe = ([cx, cz, rx, rz], i, x, z) => { const u = (x - cx) / rx, v = (z - cz) / rz, t = Math.atan2(v, u); return (1 + 0.06 * Math.sin(3 * t + i * 2.1) + 0.035 * Math.sin(5 * t + i) - Math.hypot(u, v)) * Math.min(rx, rz); };
export function coast(l, x, z) { let e = core(l, x, z); if (e > 20 || !l.lobes) return e; for (let i = 0; i < l.lobes.length; i++) { const [cx, cz, rx, rz] = l.lobes[i], u = (x - cx) / rx, v = (z - cz) / rz, n = Math.sqrt(u * u + v * v), m = rx < rz ? rx : rz; if ((1.095 - n) * m < -14) continue; if ((0.905 - n) * m > 20) return (0.905 - n) * m; const d = lobe(l.lobes[i], i, x, z), h = Math.max(SOFT - Math.abs(e - d), 0) / SOFT; e = Math.max(e, d) + h * h * SOFT * 0.25; } return e; }
// 段々の台地は、もとの島の外で なだらかに ひくくなる（1=もとの高さ 0=平地）
export const lift = (l, x, z) => (l.lobes ? sm(-15, 1, core(l, x, z)) : 1);
// 川や溶岩の道からの距離
export const brook = (l, x, z) => { let d = 99; for (const s of l.brooks || []) for (let i = 1; i < s.length; i++) { const [a, b] = s[i - 1], [c, e] = s[i]; if (x < Math.min(a, c) - 6 || x > Math.max(a, c) + 6 || z < Math.min(b, e) - 6 || z > Math.max(b, e) + 6) continue; const u = c - a, v = e - b, t = Math.min(1, Math.max(0, ((x - a) * u + (z - b) * v) / (u * u + v * v))); d = Math.min(d, Math.hypot(x - a - u * t, z - b - v * t)); } return d; };
// 段々の台地。t.z(x)=がけの線 t.h=高さ t.gate=坂のまん中 t.w=坂の幅の半分
const step = (t, x, z) => { const c = t.z(x), g = 1 - sm(t.w, t.w + 1.3, Math.abs(x - t.gate)); return t.h * ((1 - g) * sm(c + 0.75, c - 0.75, z) + g * sm(c + 7.5, c - 5.5, z)); };
export function land(l, x, z) {
  const e = coast(l, x, z); if (e < -7.5 && !l.brooks) return -2.6; let h = 0; if (z < 30 && e > 1) for (const t of l.steps || []) h += step(t, x, z); if (h) h *= lift(l, x, z); if (e > 1) for (const [cx, cz, k, r] of l.hills || []) { const q = ((x - cx) ** 2 + (z - cz) ** 2) / r; if (q < 9) h += k * Math.exp(-q); }
  if (h > 0) for (const [cx, cz, r] of l.pools || []) h *= sm(r, r + 9, Math.hypot(x - cx, z - cz)); for (const [cx, cz, r] of l.pools || []) h -= 1.1 * sm(r + 0.8, r - 3.2, Math.hypot(x - cx, z - cz));
  for (const [cx, cz, r, d] of l.pits || []) h -= d * sm(r + 1.6, r - 1.2, Math.hypot(x - cx, z - cz));
  h += 0.2 * (1 + Math.sin(x * 0.19 + 1) * Math.cos(z * 0.16)) * (l.flat || []).reduce((k, [cx, cz, r]) => k * sm(r, r + 5, Math.hypot(x - cx, z - cz)), 1);
  return -2.6 + 2.75 * sm(-7, 5, e) + h * sm(1.5, l.steep || 9, e) - (l.brooks ? 0.55 * sm(1.9, 0.8, brook(l, x, z)) : 0);
}
export const seaY = (wx, z) => { const l = landAt(wx), x = wx - l.x, h = land(l, x, z); for (const [bx, bz, w, d] of l.bridges || []) if (Math.abs(x - bx) < w + 0.1 && Math.abs(z - bz) < d) { const k = (z - bz) / d; return lerp(land(l, bx, bz - d - 0.3), land(l, bx, bz + d + 0.3), (k + 1) / 2) + 0.06 + 0.30 * Math.cos(k * Math.PI / 2); } return Math.abs(x) < 1.5 && z > PIER.z0 && z < PIER.z1 + 0.5 ? Math.max(h, DECK) : h; };

// 外まわりの木立と岩。決まった並びで 一度だけ作る。道・建物・人・しらべる所・妖の いる所は あける
const rng = (q) => () => (q = (q * 1664525 + 1013904223) >>> 0) / 4294967296;
export const wayDist = (l, x, z) => { let d = 99; for (const [p, w] of l.ways) for (let i = 1; i < p.length; i++) { const [a, b] = p[i - 1], [c, e] = p[i], u = c - a, v = e - b, t = Math.min(1, Math.max(0, ((x - a) * u + (z - b) * v) / (u * u + v * v))); d = Math.min(d, Math.hypot(x - a - u * t, z - b - v * t) - w / 2); } return d; };
export function grown(l) {
  if (l.grown) return l.grown; const o = l.grown = { trees: [], rocks: [] }; if (!l.wide) return o; const r = rng(91 + l.x), busy = [...l.build.map(([, x, z]) => [x, z, 7]), ...l.props.map(([, x, z, , m, s]) => [x, z, (m || 3 * (s || 1)) + 1.6]), ...l.people.map((p) => [p.lx, p.z, 3.5]), ...l.looks.map((q) => [q.x, q.z, 4]), ...l.stops.map(([, , x, z]) => [x, z, 4]), ...l.wilds.map(([, x, z]) => [x, z, 2.5])];
  const free = (x, z, m) => coast(l, x, z) > 6.5 && core(l, x, z) < 1.5 && wayDist(l, x, z) > 1.7 + m * 0.5 && !busy.some(([a, b, k]) => Math.hypot(x - a, z - b) < k + m) && !(l.pools || []).some(([a, b, k]) => Math.hypot(x - a, z - b) < k + 1.5) && !(l.pits || []).some(([a, b, k]) => Math.hypot(x - a, z - b) < k + 2.5) && (!l.brooks || brook(l, x, z) > 3.4) && !(l.wide.lake && Math.hypot(x - l.wide.lake[0], z - l.wide.lake[1]) < l.wide.lake[2] + 2) && !o.trees.some(([a, b]) => Math.hypot(x - a, z - b) < 3.0 + m);
  for (const [cx, cz, R, n, kind] of l.wide.woods) { for (let i = 0, k = 0; i < n * 14 && k < n; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * R, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; if (free(x, z, 0)) { o.trees.push([x, z, 0.9 + r() * 0.5, kind]); k++; } } }
  for (let i = 0; i < 900 && o.rocks.length < 34; i++) { const x = BOX.x0 + r() * 236, z = BOX.z0 + r() * 176, s = 0.7 + r() * 0.9; if (free(x, z, 1.5) && !o.rocks.some(([a, b]) => Math.hypot(x - a, z - b) < 9)) o.rocks.push([x, z, s]); }
  return o;
}
// 当たり。建物・小道具・木・石を、島ごとに 一度だけ まとめる
export function solids(l) {
  return (l.solid ??= [...l.build.flatMap(([, x, z, r, s]) => s.map(([a, b, m]) => [...turned(x, z, r, a, b), m])), ...(l.props || []).filter((p) => p[4]).map(([, x, z, , m]) => [x, z, m]), ...(l.trees || []).map(([x, z, k]) => [x, z, 0.42 * k]), ...(l.rocks || []).map(([x, z, k]) => [x, z, 1.25 * k]), ...grown(l).trees.map(([x, z, k]) => [x, z, 0.42 * k]), ...grown(l).rocks.map(([x, z, k]) => [x, z, 1.25 * k])]);
}
export const people = (l) => l.people.map((p) => ({ ...p, ...at(l.id, p.lx, p.z), stay: true, sea: l.id }));
export function resolve(p, r = 0.36) {
  const l = landAt(p.x); let x = p.x - l.x, { z } = p;
  for (let k = 0; k < 2; k++) {
    for (const [cx, cz, m] of solids(l)) { const dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz), w = m + r; if (d < w) { x = d > 1e-4 ? cx + dx / d * w : cx + w; z = d > 1e-4 ? cz + dz / d * w : cz; } }
    for (const q of [...l.people, { lx: l.master.lx, z: l.master.z }]) { const dx = x - q.lx, dz = z - q.z, d = Math.hypot(dx, dz), w = 0.3 + r; if (d < w) { x = q.lx + (dx / d || 0) * w; z = q.z + (dz / d || 1) * w; } }
    for (const t of l.steps || []) { const c = t.z(x), d = z - c, m = 1.0 + r; if (Math.abs(d) < m && lift(l, x, z) * t.h > 1.7) { if (Math.abs(x - t.gate) < t.w + 0.5) x = t.gate + Math.max(r - t.w - 0.2, Math.min(t.w + 0.2 - r, x - t.gate)); else z = c + (d < 0 ? -m : m); } }
    for (const [cx, cz, m] of [...(l.pits || []), ...(l.pools || []).map(([a, b, q]) => [a, b, q - 1.9])]) { const dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz), w = m + 0.5 + r; if (d < w) { x = cx + (dx / d || 1) * w; z = cz + (dz / d || 0) * w; } }
    const on = (l.bridges || []).find(([bx, bz, bw, bd]) => Math.abs(x - bx) < bw + 0.6 && Math.abs(z - bz) < bd); if (on) x = Math.max(on[0] - on[2] + r, Math.min(on[0] + on[2] - r, x));
    if (l.hot && !on) for (const s of l.brooks) for (let i = 1; i < s.length; i++) { const [a, b] = s[i - 1], [c, e] = s[i], u = c - a, v = e - b, t = Math.min(1, Math.max(0, ((x - a) * u + (z - b) * v) / (u * u + v * v))), px = a + u * t, pz = b + v * t, dx = x - px, dz = z - pz, d = Math.hypot(dx, dz), w = 1.5 + r; if (d < w) { x = px + (dx / d || 1) * w; z = pz + (dz / d || 0) * w; } }
    if (z > PIER.z0 && Math.abs(x) < 1.6) { x = Math.max(r - 1.5, Math.min(1.5 - r, x)); z = Math.min(z, PIER.z1 - r); continue; }      // 桟橋の上
    for (let i = 0; i < 8; i++) { const e = coast(l, x, z); if (e >= 2.2) break; const gx = coast(l, x + 0.5, z) - coast(l, x - 0.5, z), gz = coast(l, x, z + 0.5) - coast(l, x, z - 0.5), g = Math.hypot(gx, gz) || 1; x += gx / g * Math.min(2, 2.2 - e + 0.01); z += gz / g * Math.min(2, 2.2 - e + 0.01); }
  }
  p.x = l.x + x; p.z = z; return p;
}
export const areaOf = (wx, z) => { const l = landAt(wx); return l.area(wx - l.x, z); };
// さわれる物。船・しらべる所・休み所（heal）
export function reach(p) {
  const l = landAt(p.x), x = p.x - l.x, { z } = p, d = (q) => Math.hypot(x - q.x, z - q.z); if (Math.hypot(x, z - 55.5) < 2.4) return { kind: 'boat', text: '船にのる', d: 1 };
  if (l.rest && d(l.rest) < (l.rest.r || 1.6)) return { kind: 'searest', text: l.rest.act, d: d(l.rest) };
  const q = l.looks.find((o) => d(o) < (o.r || 1.7)); return q ? { kind: 'tell', lines: q.lines, text: 'しらべる', d: d(q) } : null;
}
// カメラと主人公の間に、大きな建物や がけがあるか
export function hides(x0, y0, z0, x1, y1, z1) {
  const l = landAt(x0), t = (l.tall ??= l.build.flatMap(([, x, z, r, s, top]) => s.map(([a, b, m]) => [...turned(x, z, r, a, b), m + 0.7, top || 5.2])));
  for (let i = 2; i <= 10; i++) { const k = i / 10, x = x0 + (x1 - x0) * k - l.x, y = y0 + (y1 - y0) * k, z = z0 + (z1 - z0) * k, g = land(l, x, z); if (y < g + 0.35 || t.some(([a, b, m, top]) => y < g + top && Math.hypot(x - a, z - b) < m)) return true; } return false;
}
// 野の妖。物語でその島へ渡れる章より 前には だれも行けないので、いつでも いる
export const WILDS = Object.values(LANDS).flatMap((l) => l.wilds.map(([kind, x, z, lv, move, foes, more], i) => ({ id: `${l.id}${i}`, kind, ...at(l.id, x, z), lv, move, foes: foes || [kind], sea: l.id, ...more })));

// ---- 輪守。島ごとの強者。6体の輪を、自分のくせで回す。勝つと「しるし」がもらえ、カギマスターランクの課題になる
// 船の土地ではない所の輪守。since = この場面が おわると やってくる（くろがね x=-2500、五彩 x=1000、めぐり島は そのまま）
const NEAR = [
  { land: 'isle', id: 'iroha', place: '五彩の島', name: '色の輪守イロハ', model: 'iroha', since: 'c3-m8', x: 1000 + 12.6, z: 33.0, rot: -0.5, lv: 19, style: 'first', gold: 600, mark: '色のしるし', tough: [0.72, 0.8], color: 0xe8709a,
    foes: ['kakashimaru', 'karebaku', 'kazekomori', 'dongurin', 'kozenigani', 'denchi'],
    lines: ['わあ、いい色！ ……あ、服じゃなくて、きみの鍵の輪の話ね。', 'わたしは 色の輪守、イロハ。輪は、六つの色を ならべる絵の具皿なの。', 'となりに どの色を おくかで、ぜんぜん ちがう絵に なるんだよ。', 'きみの絵、見せて！ わたしのは、はみ出すくらい 元気だよ！'],
    win: ['あははっ、まけちゃった！ いちばん きれいな色を 見せてもらったから、いいんだ。', 'はい、「色のしるし」。この先の島にも、輪守は いるよ。みんな、色が ちがうの！'], lose: ['まぜすぎると、色は にごっちゃう。おちついて、もういちど！'], again: ['あ、来た来た！ きょうの きみは、どんな色？'] },
  { land: 'kuro', id: 'hagane', place: 'くろがね島', name: '鋼の輪守ハガネ', model: 'hagane', since: 'c4-e', x: -2500 + 6.8, z: -15.5, rot: -0.35, lv: 27, style: 'keen', gold: 1000, mark: '鋼のしるし', tough: [0.72, 0.78], color: 0x5a6a86,
    foes: ['kozenigani2', 'kagitcho', 'momoguruma', 'dongurin2', 'kakiguma', 'denchi'],
    lines: ['……音で わかる。いい鍵を、いい手が まわしている音だ。', 'おれは 鋼の輪守、ハガネ。さびが 落ちて、やっと 自分の名前を 思いだした。', '鋼はな、たたかれた数だけ 強くなる。輪も、おんなじだ。', 'えんりょは いらん。……打ってこい！'],
    win: ['……いい音だ。芯まで ひびいた。', '「鋼のしるし」だ。おれの打った中で、二番めに いい。……一番は、まだ これから打つ。'], lose: ['ひびが 入ったら、火に入れて また打つ。それだけだ。'], again: ['来たか。炉の火は、おとしてないぞ。'] },
];
const LAST = { land: 'meguri', id: 'itsuka', place: 'めぐり島', name: '忘れな草の輪守イツカ', model: 'itsuka', since: 'c6-b', keeps: true, x: -55.4, z: -66.4, rot: 0.3, lv: 45, style: 'deep', gold: 2400, mark: 'おもいでのしるし', tough: [0.84, 0.76], color: 0x6a8ae0,
  foes: ['kamakurashi2', 'hoshimoguri2', 'andokojo2', 'momoguruma2', 'denchi2', 'yozorayagi2'],
  lines: ['……{you}さん、ですね。はい。わたしは、おぼえています。', '忘れな草の輪守、イツカ。だれかが わすれた物を、かわりに おぼえている番人です。', 'あなたが 回した輪の音も、ぜんぶ。はじめての戦いの、あの ふるえた音から。', 'だから、さいごの ひとつを 聞かせてください。……いまの あなたの、輪の音を。'],
  win: ['……ああ。とても、いい音。これは、ずっと わすれません。', '「おもいでのしるし」です。なくしても だいじょうぶ。わたしが、おぼえていますから。'], lose: ['いまの音も、ちゃんと おぼえました。また、来てくださいね。'], again: ['{you}さん。きょうの音を、ききに 来ました。'] };
export const MASTERS = [...NEAR, ...Object.values(LANDS).map((l) => ({ land: l.id, place: l.name, ...l.master, ...at(l.id, l.master.lx, l.master.z) })), LAST];
export const guards = (land) => MASTERS.filter((m) => m.land === land).map((m) => ({ ...m, master: true, stay: true }));
export const masterOf = (id) => MASTERS.find((m) => m.id === id);
export const beaten = (s, id) => s.masters?.[id] || 0;
// 再戦は、こちらの隊に合わせて 強くなる（はじめの強さよりは下がらない）
export const rematch = (s, m, team) => (beaten(s, m.id) ? Math.max(m.lv + 3, Math.min(60, team)) : m.lv);
export function winMaster(s, id) { const m = masterOf(id), n = ((s.masters ??= {})[id] || 0) + 1; s.masters[id] = n; const first = n === 1; if (first) s.gold += m.gold; else s.gold += Math.round(m.gold * 0.3); return { first, n, gold: first ? m.gold : Math.round(m.gold * 0.3) }; }
