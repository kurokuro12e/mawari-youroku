// 島ごとのダンジョン。図面（マス目）から、歩ける所・高さ・仕掛けの決まりを作る（画面を持たず、テストからも使う）。見た目は dunview.js
// 一つの島に、一つのダンジョン。図面は dunmaps.js。ほかの土地と同じ座標の、ずっと西（x=-7000 から）に、階ごとに離して置いてある
import { DUNS, denOf } from './dunmaps.js';
export { DUNS, denOf };
export const CELL = 3, FAR = 150, DX = -7000, DGAP = 300;
export const onDun = (x) => x < -6800 && x > -9800;
const LIST = Object.entries(DUNS).map(([id, d], k) => Object.assign(d, { id, k, x: DX - k * DGAP }));
// ---- 図面を読む。階 f = { d, i, w, h, x0, z0, cells, things }
//  *=一回だけの星の橋 $=二回の星の橋  #=岩 .=床 ~=深いあな +=床の線路 ==あなの上の線路 %=板の橋 _=氷 文字=things の物（床の上）
for (const d of LIST) d.floors.forEach((f, i) => {
  f.d = d; f.i = i; f.h = f.map.length; f.w = f.map[0].length; f.x0 = d.x - f.w * CELL / 2; f.z0 = -i * FAR - f.h * CELL / 2; f.cells = []; f.things = [];
  f.map.forEach((row, r) => [...row].forEach((c, q) => { const t = f.at?.[c]; f.cells.push(t ? t.on || '.' : c); if (c === 'B') f.seat = { x: f.x0 + (q + 0.5) * CELL, z: f.z0 + (r + 0.5) * CELL }; if (t) f.things.push({ ...t, c, id: `${d.id}${i}${c}${f.map.slice(0, r + 1).join('').slice(0, r * f.w + q).split(c).length}`, q, r, x: f.x0 + (q + 0.5) * CELL, z: f.z0 + (r + 0.5) * CELL }); }));
});
export const duns = LIST, dunOf = (id) => DUNS[id];
export const floorOf = (x, z) => { if (!onDun(x)) return null; const d = LIST[Math.round((DX - x) / DGAP)]; return d ? d.floors[Math.max(0, Math.min(d.floors.length - 1, Math.round(-z / FAR)))] : null; };
export const cellAt = (f, q, r) => (q < 0 || r < 0 || q >= f.w || r >= f.h ? '#' : f.cells[r * f.w + q]);
export const posOf = (f, q, r) => ({ x: f.x0 + (q + 0.5) * CELL, z: f.z0 + (r + 0.5) * CELL });
export const cellOf = (f, x, z) => [Math.floor((x - f.x0) / CELL), Math.floor((z - f.z0) / CELL)];
const WALK = new Set(['.', '+', '%', '_', '*', '$']), HOLE = new Set(['~', '=', '^', '-']), DECK = '%=*$';
// ---- 水かさ（f.tide のある階だけ）。0=低い 1=まん中 2=高い。図面: ;=浅い段 ,=川底 ^=高い水の浮き橋 -=まん中の水の浮き橋 ~=深い水（いつも わたれない）
export const LEVELS = [-2.45, -1.25, -0.22], RAFT = 0.2;
const DRY = { ';': (n) => n < 2, ',': (n) => n === 0, '^': (n) => n === 2, '-': (n) => n === 1 }, WETS = new Set([';', ',']);
export const wet = (f) => f.tide !== undefined;
export const tideOf = (st, f) => { const v = st.flag[`${f.i}tide`]; return v === 0 || v === 1 || v === 2 ? v : f.tide; };
export const rafty = (c) => c === '^' || c === '-';
// この階の歩ける所を、いまの水かさに あわせる
const settle = (st, f) => { if (wet(f)) f.now = tideOf(st, f); else if (f.sky) fade(st, f); };
// ---- 風むき（f.wind のある階だけ）。0=北 1=東 2=南 3=西 へ ふく。風見をまわすと 時計まわりに かわる。舞い台から、風のふくほうの あなを とびこえる
export const WINDS = [[0, -1], [1, 0], [0, 1], [-1, 0]], WINDNAME = ['北', '東', '南', '西'];
export const windy = (f) => f.wind !== undefined;
export const windOf = (st, f) => { const v = st.flag[`${f.i}wind`]; return Number.isInteger(v) && v >= 0 && v < 4 ? v : f.wind; };
// 舞い台 o から とんだ時に おりるマス。とべない時は null
export function fly(st, f, o, w = windOf(st, f)) { const [a, b] = WINDS[w]; let q = o.q + a, r = o.r + b, n = 0; while (cellAt(f, q, r) === '~' && n < 14) { q += a; r += b; n++; } return n && !blocked(st, f, [], q, r) ? { q, r, n } : null; }
// ---- 声のこだま（f.echo の階だけ）。ラッパで よぶと 声が まっすぐ進み、氷の鏡で 直角に はねかえる。谷は こえ、かべ・とじた戸・つららの柱で止まる
// 鏡のむき 0=／ 1=＼。ひと声で 同じ組の鈴が ぜんぶ鳴ると、戸がひらく
export const noisy = (f) => !!f.echo;
export const faceOf = (st, o) => { const v = st.flag[`${o.id}m`]; return v === 0 || v === 1 ? v : o.face || 0; };
export function shout(st, f, o) {
  let q = o.q, r = o.r, [a, b] = WINDS[o.to], end = 'wall'; const path = [[q, r]], hits = [], turns = [], seen = new Set();
  for (let n = 0; n < 200; n++) {
    q += a; r += b; if (cellAt(f, q, r) === '#') break; const t = f.things.filter((k) => k.q === q && k.r === r), k = `${q},${r},${a},${b}`; if (seen.has(k)) { end = 'loop'; break; } seen.add(k);
    if (t.some((k) => k.t === 'pillar' || k.t === 'horn' || ((k.t === 'gate' || k.t === 'lock') && !isOpenGate(st, f, k)))) { end = t.some((k) => k.t === 'gate') ? 'gate' : 'stop'; path.push([q - a * 0.5, r - b * 0.5]); return { path, hits, turns, end }; }
    path.push([q, r]); const c = t.find((k) => k.t === 'chime'); if (c && !hits.some((h) => h.o === c)) hits.push({ o: c, at: path.length - 1 });
    const m = t.find((k) => k.t === 'mirror'); if (m) { [a, b] = faceOf(st, m) ? [b, a] : [-b, -a]; turns.push({ o: m, at: path.length - 1 }); }
  }
  return { path, hits, turns, end };
}
// ---- 星の橋（f.sky の階だけ）。島と島を むすぶ橋は、わたると きえる。ぜんぶ わたりおえると 星座が むすばれ、橋は ずっと のこる
// f.spans = [{ cells, n: わたれる回数, ends: [{ q, r, isle }, …] }]、f.isle = マスごとの 島の番号
export const starry = (f) => !!f.sky;
for (const d of LIST) for (const f of d.floors) if (f.sky) {
  const at = (q, r) => f.cells[r * f.w + q], br = (c) => c === '*' || c === '$', seen = new Set(); f.spans = []; f.spanOf = {}; f.isle = {}; let n = 0;
  const flood = (q, r, yes, put) => { const l = [[q, r]]; seen.add(r * f.w + q); for (const [x, y] of l) { put(x, y); for (const [a, b] of WINDS) { const k = (y + b) * f.w + x + a; if (!seen.has(k) && yes(at(x + a, y + b))) { seen.add(k); l.push([x + a, y + b]); } } } return l; };
  f.cells.forEach((c, k) => { if (!seen.has(k) && c !== '#' && c !== '~' && !br(c)) { flood(k % f.w, Math.floor(k / f.w), (v) => v !== '#' && v !== '~' && !br(v), (x, y) => { f.isle[y * f.w + x] = n; }); n++; } });
  f.cells.forEach((c, k) => { if (seen.has(k) || !br(c)) return; const i = f.spans.length, cells = flood(k % f.w, Math.floor(k / f.w), (v) => v === c, (x, y) => { f.spanOf[y * f.w + x] = i; }), ends = cells.flatMap(([x, y]) => WINDS.map(([a, b]) => ({ q: x + a, r: y + b, isle: f.isle[(y + b) * f.w + x + a] })).filter((e) => e.isle !== undefined)); f.spans.push({ i, c, n: c === '$' ? 2 : 1, cells, ends }); });
}
// 橋ごとの、わたった回数
export const trod = (st, f) => { const v = st.flag[`${f.i}sky`]; return typeof v === 'string' && v.length === f.spans.length && /^[0-2]+$/.test(v) ? [...v].map(Number) : f.spans.map(() => 0); };
export const tied = (st, f) => !!st.flag[`${f.i}main`];
function fade(st, f) { const u = tied(st, f) ? null : trod(st, f); for (const s of f.spans) { const c = u && u[s.i] >= s.n ? '~' : s.c; if (f.cells[s.cells[0][1] * f.w + s.cells[0][0]] !== c) for (const [q, r] of s.cells) f.cells[r * f.w + q] = c; } }
export const spanAt = (f, q, r) => f.spanOf?.[r * f.w + q] ?? -1, isleAt = (f, q, r) => f.isle?.[r * f.w + q] ?? -1;
// 橋 i の、どちらの はしに近いか（0か1）
export const endNear = (f, i, p) => { const [a, b] = f.spans[i].ends.map((e) => { const c = posOf(f, e.q, e.r); return Math.hypot(c.x - p.x, c.z - p.z); }); return b < a ? 1 : 0; };
// 橋 i を わたりきった。done: 星座が むすばれた / gone: 橋が きえた
export function cross(st, f, i) { if (tied(st, f)) return {}; const u = trod(st, f); if (u[i] >= f.spans[i].n) return {}; u[i]++; st.flag[`${f.i}sky`] = u.join(''); const done = u.every((v, k) => v >= f.spans[k].n); if (done) { st.flag[`${f.i}main`] = true; delete st.flag[`${f.i}sky`]; } settle(st, f); return { done, gone: u[i] >= f.spans[i].n, left: u.reduce((a, v, k) => a + f.spans[k].n - v, 0) }; }
// いまの島から、もう わたれる橋がない
export const stranded = (st, f, isle) => { if (tied(st, f) || isle < 0) return false; const u = trod(st, f); return u.some((v) => v) && !f.spans.some((s) => u[s.i] < s.n && s.ends.some((e) => e.isle === isle)); };
// 橋を もとにもどす（まちがえた回数も おぼえる）
export function mend(st, f) { delete st.flag[`${f.i}sky`]; st.flag[`${f.i}miss`] = (st.flag[`${f.i}miss`] || 0) + 1; settle(st, f); }
// この島から のこりを ぜんぶ わたりきれる、つぎの橋。むりなら -1
export function plan(st, f, isle, u = trod(st, f)) { const left = f.spans.reduce((a, s) => a + s.n - u[s.i], 0), goal = isleAt(f, ...(({ q, r }) => [q, r + 1])(f.things.find((o) => o.t === 'gate' && o.flag === 'main'))); if (!left) return isle === goal ? -2 : -1; for (const s of f.spans) { if (u[s.i] >= s.n) continue; const k = s.ends.findIndex((e) => e.isle === isle); if (k < 0) continue; u[s.i]++; const r = plan(st, f, s.ends[1 - k].isle, u); u[s.i]--; if (r !== -1) return s.i; } return -1; }
const canWalk = (f, c) => WALK.has(c) || (wet(f) && !!DRY[c]?.(f.now ?? f.tide));
// まわりのマスを ぼかして、なめらかな値にする（1=ひらけている 0=ふさがっている）
const S = 0.36, erf = (x) => { const t = 1 / (1 + 0.3275911 * Math.abs(x)), y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return x < 0 ? -y : y; };
const part = (a) => 0.5 * (erf((a + 0.5) / (S * 1.41421)) - erf((a - 0.5) / (S * 1.41421)));
function blur(f, x, z, yes) {
  const u = (x - f.x0) / CELL - 0.5, v = (z - f.z0) / CELL - 0.5, q0 = Math.round(u), r0 = Math.round(v); let n = 0;
  const wx = [-1, 0, 1].map((k) => part(q0 + k - u)), wz = [-1, 0, 1].map((k) => part(r0 + k - v));
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) if (yes(cellAt(f, q0 + i - 1, r0 + j - 1))) n += wx[i] * wz[j];
  return n;
}
const isOpen = (c) => c !== '#', isHole = (c) => HOLE.has(c);
export const openAt = (f, x, z) => blur(f, x, z, isOpen), walkAt = (f, x, z) => blur(f, x, z, (c) => canWalk(f, c)), iceAt = (f, x, z) => blur(f, x, z, (c) => c === '_'), holeAt = (f, x, z) => blur(f, x, z, (c) => isHole(c) || c === '%' || c === '*' || c === '$');
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const WALLH = 4.3;
// 床の高さ。岩かべは なめらかに立ちあがり、上はでこぼこ。あなは深く落ちる。deck: 板の橋の上も床とみる（人が歩く高さ）
export function groundY(f, x, z, deck = true) {
  if (f.d.air) { const o = openAt(f, x, z), low = o < 0.5 ? 9.5 * sm(0.5, 0.16, o) : 0; return -low - (deck ? 0 : 0.5 * sm(7.5, 6.6, Math.hypot(x - f.seat.x, z - f.seat.z))); }
  const o = openAt(f, x, z), a = x - f.d.x, b = z + f.i * FAR, roll = 0.05 * Math.sin(a * 0.9) * Math.cos(b * 0.8); let y = roll;
  if (o < 0.5) { const k = sm(0.5, 0.10, o + 0.05 * Math.sin(a * 1.7 + b * 0.6) + 0.035 * Math.sin(b * 2.3 - a * 0.9)); y += WALLH * k * (1 + 0.16 * Math.sin(a * 0.55 + 1) * Math.cos(b * 0.47)) + 0.35 * k * Math.sin(a * 1.9) * Math.sin(b * 1.6); }
  if (wet(f)) {
    const c = deck ? cellAt(f, ...cellOf(f, x, z)) : ''; if (rafty(c) && canWalk(f, c)) return LEVELS[f.now ?? f.tide] + RAFT;
    const d = blur(f, x, z, isHole), e = d + blur(f, x, z, (q) => q === ','), a = e + blur(f, x, z, (q) => q === ';'); return o < 0.5 ? y - 2.2 * sm(0.3, 0.5, o) * sm(0.2, 0.5, d) : y - 1.0 * sm(0.5, 0.92, a / o) - 1.1 * sm(0.5, 0.92, e / o) - 2.2 * sm(0.5, 0.92, d / o);
  }
  if (f.sky && deck) return y - 7 * sm(0.42, 0.72, blur(f, x, z, (c) => c === '~'));
  const h = holeAt(f, x, z); if (h > 0.42 && !(deck && DECK.includes(cellAt(f, ...cellOf(f, x, z))))) y -= 7 * sm(0.42, 0.72, h); return y;
}
export const dunY = (x, z) => { const f = floorOf(x, z); return f ? groundY(f, x, z) : 0; };

// かざり。壁ぎわと 細い通路に、決まった並びで置く（遊ぶたびに同じ）。k=部品 m=当たりの半径
const rng = (q) => () => (q = (q * 1664525 + 1013904223) >>> 0) / 4294967296;
for (const d of LIST) d.floors.forEach((f) => {
  const r = rng(f.w * 31 + f.i * 977 + d.k * 131 + 5), rock = (q, e) => cellAt(f, q, e) === '#', plain = (q, e) => cellAt(f, q, e) === '.' && !f.things.some((o) => Math.abs(o.q - q) + Math.abs(o.r - e) < 2), L = f.look || d.looks; f.deco = []; f.lights = [];
  for (let e = 1; e < f.h - 1; e++) for (let q = 1; q < f.w - 1; q++) {
    if (!canWalk(f, cellAt(f, q, e))) continue; const c = posOf(f, q, e), side = rock(q - 1, e) && rock(q + 1, e), deep = rock(q, e - 1) && rock(q, e + 1), far = (m) => f.lights.every((l) => Math.hypot(l.x - c.x, l.z - c.z) > m);
    if (L.frame && (side !== deep) && cellAt(f, q, e) === '.' && !f.things.some((o) => o.q === q && o.r === e) && far(7)) { f.deco.push({ k: L.frame, x: c.x, z: c.z, rot: side ? 0 : Math.PI / 2, tall: true }); f.lights.push({ x: c.x, z: c.z, y: 2.5, c: L.light }); continue; }
    if (!plain(q, e) || (d.air && Math.hypot(c.x - f.seat.x, c.z - f.seat.z) < 9.5)) continue; const s = [[0, -1, 0], [-1, 0, Math.PI / 2], [1, 0, -Math.PI / 2], [0, 1, Math.PI]].find(([a, b]) => rock(q + a, e + b) && canWalk(f, cellAt(f, q - a, e - b)) && canWalk(f, cellAt(f, q - b, e + a)) && canWalk(f, cellAt(f, q + b, e - a))); if (!s) continue;
    const at = (n) => ({ x: c.x + s[0] * n, z: c.z + s[1] * n }); if (L.lamp && far(9) && !s[1] !== (r() < 0.3)) { const p = at(1.15); f.deco.push({ k: L.lamp, ...p, rot: s[2] - Math.PI / 2, m: 0.3, tall: true }); f.lights.push({ x: p.x - s[0] * 0.66, z: p.z - s[1] * 0.66, y: 1.7, c: L.light }); continue; }
    if (r() < (L.much ?? 0.42)) { const k = L.list[Math.floor(r() * L.list.length)], p = at(d.air ? 0.95 : 1.25 + r() * 0.15), u = (r() - 0.5) * 0.9; f.deco.push({ k, x: p.x + s[1] * u, z: p.z + s[0] * u, rot: s[2] + (r() - 0.5) * 0.7, s: 0.85 + r() * 0.35, m: 0.62, glow: L.glow?.[k] }); if (L.glow?.[k]) f.lights.push({ x: p.x, z: p.z, y: 0.9, c: L.glow[k], small: true }); }
  }
});

// ---- 記録。s.dun[id] = { got: 開けた箱・取った鍵など, flag: 動かした仕掛け, deep: いちばん深く行った階, boss }
export function fix(s, id) { const a = ((s.dun && typeof s.dun === 'object' ? s.dun : (s.dun = {}))[id] ??= {}); if (!Array.isArray(a.got)) a.got = []; if (!a.flag || typeof a.flag !== 'object') a.flag = {}; a.deep = Number.isInteger(a.deep) ? a.deep : 0; a.keys = Number.isInteger(a.keys) ? a.keys : 0; return a; }
const named = (f, t) => f.things.filter((o) => o.t === t);
export const flagOn = (st, f, name) => { const k = `${f.i}${name}`; return !!st.flag[k]; };
// とびら・こうし戸が ひらいているか
export const isOpenGate = (st, f, o) => (o.dir !== undefined ? windOf(st, f) === o.dir : o.lv !== undefined ? tideOf(st, f) === o.lv : o.t === 'lock' ? st.got.includes(o.id) : o.inv ? !flagOn(st, f, o.flag) : flagOn(st, f, o.flag));
// 岩の いまの場所。とけた仕掛けの岩は、床板の上に のったまま
export function rocksOf(st, f) { const r = named(f, 'rock').map((o) => ({ q: o.q, r: o.r, o })); for (const name of new Set(named(f, 'plate').map((p) => p.flag))) if (flagOn(st, f, name)) { const ps = named(f, 'plate').filter((p) => p.flag === name); r.filter((k) => k.o.flag === name).forEach((k, i) => { if (ps[i]) { k.q = ps[i].q; k.r = ps[i].r; } }); } return r; }
const SOLID = new Set(['chest', 'lever', 'lamp', 'spring', 'sign', 'reset', 'post', 'valve', 'plug', 'vane', 'horn', 'mirror', 'chime', 'pillar', 'bench']);
// そのマスに、物があって通れないか
export function blocked(st, f, rocks, q, r) { settle(st, f); if (!canWalk(f, cellAt(f, q, r))) return true; if (rocks.some((k) => k.q === q && k.r === r)) return true; return f.things.some((o) => o.q === q && o.r === r && (SOLID.has(o.t) || ((o.t === 'gate' || o.t === 'lock') && !isOpenGate(st, f, o)))); }
// 岩をおす。すすめたら true。床板が ぜんぶ ふまれたら、そのしるしを のこす
export function push(st, f, rocks, k, dq, dr) {
  const q = k.q + dq, r = k.r + dr; if (blocked(st, f, rocks, q, r) || cellAt(f, q, r) !== '.' || f.things.some((o) => o.q === q && o.r === r && o.t !== 'plate')) return null;
  if (named(f, 'plate').some((p) => p.q === k.q && p.r === k.r && flagOn(st, f, p.flag))) return null;                  // はまった岩は、もう動かない
  k.q = q; k.r = r; const p = named(f, 'plate').find((o) => o.q === q && o.r === r); if (!p) return { moved: true };
  const all = named(f, 'plate').filter((o) => o.flag === p.flag).every((o) => rocks.some((w) => w.q === o.q && w.r === o.r)); if (all) st.flag[`${f.i}${p.flag}`] = true; return { moved: true, plate: true, done: all };
}
// 氷の上を すべる。止まるマスを返す
export function slide(st, f, rocks, q, r, dq, dr) { let n = 0; for (;;) { const a = q + dq, b = r + dr; if (blocked(st, f, rocks, a, b)) return { q, r, n }; q = a; r = b; n++; if (cellAt(f, q, r) !== '_' || n > 60) return { q, r, n }; } }
// トロッコの行き先（切りかえレバーで かわる）と、線路の道すじ
export function ride(st, f, o) {
  const name = typeof o.to === 'string' ? o.to : o.to[flagOn(st, f, o.flag) ? 1 : 0], e = f.things.find((t) => t.c === name), from = { [o.r * f.w + o.q]: -1 }, list = [[o.q, o.r]], rail = (q, r) => '+='.includes(cellAt(f, q, r)) || (q === e.q && r === e.r);
  for (const [q, r] of list) { if (q === e.q && r === e.r) break; for (const [a, b] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) { const k = (r + b) * f.w + q + a; if (from[k] === undefined && rail(q + a, r + b)) { from[k] = r * f.w + q; list.push([q + a, r + b]); } } }
  const path = []; for (let k = e.r * f.w + e.q; k !== -1 && k !== undefined; k = from[k]) path.unshift([k % f.w, Math.floor(k / f.w)]); return { to: e, path };
}
// 手をふれて うごかす物（レバー・灯り・箱・鍵つきの とびら）。返り値は、何がおきたか
export function use(s, f, o, add) {
  const st = fix(s, f.d.id);
  if (o.t === 'chest') { if (st.got.includes(o.id)) return null; st.got.push(o.id); if (o.gold) s.gold += o.gold; else if (o.item) add(s, o.item, o.n || 1); if (o.key) st.keys++; return { kind: 'chest', o }; }
  if (o.t === 'lever') { const k = `${f.i}${o.flag}`; if (o.once && st.flag[k]) return null; st.flag[k] = !st.flag[k]; return { kind: 'lever', on: st.flag[k], o }; }
  if (o.t === 'plug') { const k = `${f.i}${o.flag}`; if (st.flag[k]) return null; st.flag[k] = true; return { kind: 'plug', o }; }
  if (o.t === 'valve') { const was = tideOf(st, f); if (was === o.to) return null; st.flag[`${f.i}tide`] = o.to; settle(st, f); return { kind: 'tide', was, to: o.to, o }; }
  if (o.t === 'vane') { const to = (windOf(st, f) + 1) % 4; st.flag[`${f.i}wind`] = to; return { kind: 'wind', to, o }; }
  if (o.t === 'mirror') { const to = 1 - faceOf(st, o); st.flag[`${o.id}m`] = to; return { kind: 'mirror', to, o }; }
  if (o.t === 'horn') { const e = shout(st, f, o), open = [...new Set(e.hits.map((h) => h.o.flag))].filter((k) => !st.flag[`${f.i}${k}`] && named(f, 'chime').filter((c) => c.flag === k).every((c) => e.hits.some((h) => h.o === c))); for (const k of open) st.flag[`${f.i}${k}`] = true; return { kind: 'shout', ...e, open, o }; }
  if (o.t === 'lamp') { if (st.got.includes(o.id)) return null; st.got.push(o.id); const l = named(f, 'lamp').filter((q) => q.flag === o.flag), n = l.filter((q) => st.got.includes(q.id)).length; if (n === l.length) st.flag[`${f.i}${o.flag}`] = true; return { kind: 'lamp', n, all: l.length, o }; }
  if (o.t === 'lock') { if (st.got.includes(o.id)) return null; if (!st.keys) return { kind: 'locked', o }; st.keys--; st.got.push(o.id); return { kind: 'unlock', o }; }
  return null;
}
// 番人をたおした
export const beatWarden = (s, d) => { const f = duns.find((q) => q.id === d.dun).floors[d.floor]; fix(s, d.dun).flag[`${f.i}${d.warden}`] = true; };
export const guarded = (s, d) => !fix(s, d.dun).flag[`${d.floor}${d.warden}`];

// ---- 歩く
export function resolve(p, r = 0.36, s, rocks) {
  const f = floorOf(p.x, p.z); if (!f) return p; const st = s ? fix(s, f.d.id) : { got: [], flag: {} }, rs = rocks || rocksOf(st, f), thr = Math.min(0.72, 0.5 + 0.37 * r);
  const box = (q, e, m) => { const c = posOf(f, q, e), dx = p.x - c.x, dz = p.z - c.z, h = m + r; if (Math.abs(dx) < h && Math.abs(dz) < h) { if (h - Math.abs(dx) < h - Math.abs(dz)) p.x = c.x + Math.sign(dx || 1) * h; else p.z = c.z + Math.sign(dz || 1) * h; } };
  const ball = (o, m) => { const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz), w = m + r; if (d < w) { p.x = o.x + (d > 1e-4 ? dx / d : 1) * w; p.z = o.z + (d > 1e-4 ? dz / d : 0) * w; } };
  settle(st, f);
  for (let k = 0; k < 2; k++) {
    for (const q of rs) box(q.q, q.r, 1.16);
    for (const o of f.things) { if ((o.t === 'gate' || o.t === 'lock') && !isOpenGate(st, f, o)) box(o.q, o.r, CELL / 2); else if (SOLID.has(o.t)) ball(o, o.t === 'spring' ? 1.2 : o.t === 'plug' ? 1.3 : o.wide || 0.6); }
    for (const o of f.deco) if (o.m) ball(o, o.m); if (f.d.air) onStage(f, p, r);
    for (let i = 0; i < 10; i++) { const w = walkAt(f, p.x, p.z); if (w >= thr) break; const gx = walkAt(f, p.x + 0.3, p.z) - walkAt(f, p.x - 0.3, p.z), gz = walkAt(f, p.x, p.z + 0.3) - walkAt(f, p.x, p.z - 0.3), g = Math.hypot(gx, gz); if (g < 1e-5) { const c = near(f, p.x, p.z); p.x += (c.x - p.x) * 0.5; p.z += (c.z - p.z) * 0.5; continue; } const m = Math.min(0.6, Math.max(0.02, (thr - w) / (g / 0.6))); p.x += gx / g * m; p.z += gz / g * m; }
  }
  return p;
}
// 大将の舞台。まるい ふちと、四本の柱。南の まん中だけ あいている
const POSTS = [[-5.3, -1.5], [5.3, -1.5], [-4.6, 3.65], [4.6, 3.65]];
function onStage(f, p, r) { const x = p.x - f.seat.x, z = p.z - f.seat.z, l = Math.hypot(x, z); if (l > 8.4) return; if (l > 6.5 - r && !(z > 0 && Math.abs(x) < 2.4)) { const k = (6.5 - r) / l; p.x = f.seat.x + x * k; p.z = f.seat.z + z * k; } for (const [a, b] of POSTS) { const dx = p.x - f.seat.x - a, dz = p.z - f.seat.z - b, d = Math.hypot(dx, dz), m = 0.66 + r; if (d < m) { p.x = f.seat.x + a + dx / (d || 1) * m; p.z = f.seat.z + b + dz / (d || 1) * m; } } }
function near(f, x, z) { let b = null, m = 1e9; for (let r = 0; r < f.h; r++) for (let q = 0; q < f.w; q++) if (canWalk(f, cellAt(f, q, r))) { const c = posOf(f, q, r), d = Math.hypot(c.x - x, c.z - z); if (d < m) { m = d; b = c; } } return b || { x, z }; }
// 中にいる妖（data.js の SPAWNS に足す）。ward: 番人。たおすと、その名の戸がひらく
export const WILDS = LIST.flatMap((d) => d.floors.flatMap((f) => f.things.filter((o) => o.t === 'foe').map((o) => ({ id: o.id, kind: o.foes[0], x: o.x, z: o.z, move: o.move || 'roam', lv: o.lv, foes: o.foes, dun: d.id, floor: f.i, ...(o.ward ? { warden: o.ward, move: 'stay', tough: o.tough, say: o.say, done: o.done } : {}) }))));
export const markOf = (id, name = 'B') => { const o = DUNS[id].floors.flatMap((f) => f.things).find((q) => q.c === name && q.t === 'mark'); return { x: o.x, z: o.z }; };
const TEXT = { chest: 'あける', lever: 'うごかす', lamp: 'ともす', lock: 'あける', sign: 'しらべる', reset: '鳴らす', spring: 'のむ', cart: 'のる', down: 'すすむ', up: 'もどる', lift: 'のる', find: 'しらべる', valve: 'まわす', plug: '栓を ぬく', vane: '風を かえる', pad: 'とぶ', horn: 'おーい！', mirror: '鏡を まわす' };
// ふき出す湯の穴。t=秒。しずか → ゴボゴボ → ふき出す
export const GEYSER = 4.4;
export const geyserAt = (o, t) => { const u = ((t / GEYSER + o.at) % 1 + 1) % 1; return u < 0.5 ? { k: 'rest', v: 0 } : u < 0.66 ? { k: 'warn', v: 0.14 } : { k: 'blow', v: Math.min(1, (u - 0.66) * 14, (1 - u) * 9) }; };
// 手のとどく仕掛け
export function reach(s, p) {
  const f = floorOf(p.x, p.z); if (!f) return null; const st = fix(s, f.d.id); let b = null;
  for (const o of f.things) {
    if (!TEXT[o.t]) continue; const d = Math.hypot(o.x - p.x, o.z - p.z), m = o.t === 'chest' && cellAt(f, ...cellOf(f, p.x, p.z)) === '_' ? 3.2 : o.t === 'lock' || o.t === 'plug' ? 2.7 : o.t === 'spring' ? 2.9 : o.t === 'pad' ? 1.45 : 2.0; if (d > m || (b && b.d < d)) continue;
    if ((o.t === 'chest' || o.t === 'lamp' || o.t === 'lock') && st.got.includes(o.id)) continue; if ((o.t === 'valve' && tideOf(st, f) === o.to) || (o.t === 'plug' && flagOn(st, f, o.flag))) continue; if (o.t === 'lever' && o.once && flagOn(st, f, o.flag)) continue; if (o.t === 'reset' && flagOn(st, f, o.flag)) continue; if (o.t === 'lift' && !st.boss && !o.free) continue;
    b = { kind: 'dun', f, o, d: Math.min(d, 1), text: o.text || (o.t === 'valve' ? (o.to > tideOf(st, f) ? '水を ふやす' : '水を へらす') : TEXT[o.t]) };
  }
  return b;
}
// 階の入り口（下りてきた所）・おくの階段の前
const beside = (f, o) => { for (const [a, b] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) if (canWalk(f, cellAt(f, o.q + a, o.r + b)) && !f.things.some((t) => t.q === o.q + a && t.r === o.r + b)) return [a, b]; return [0, 0]; };
export function spot(f, t) { const o = f.things.find((q) => q.t === t) || f.things.find((q) => q.t === 'up') || f.things[0], [a, b] = beside(f, o); return { x: o.x + a * 2.2, z: o.z + b * 2.2, rot: Math.atan2(a, b) }; }
export const enter = (id, i = 0) => spot(DUNS[id].floors[i], 'up');
export const leave = (id) => ({ ...DUNS[id].out });
export const areaOf = (x, z) => { const f = floorOf(x, z); return f ? `${f.d.name}・${f.name}` : ''; };
// 水かさの階の 解き方さがし。いる所から target へ行くまでに、つぎに さわる物を返す（null=もう歩いて行ける、undefined=行けない）
const WAYS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
export function route(st, f, from, target, max = 4000) {
  const copy = (a) => ({ got: [...a.got], flag: { ...a.flag }, keys: a.keys }), seen = new Set(), list = [{ st: copy(st), at: from, first: null }], keep = f.now;
  const done = (v) => { f.now = keep; return v; };
  for (const a of list) {
    if (seen.size > max) break; const area = new Map([[a.at.join(), 1]]), q = [a.at]; for (const [x, y] of q) for (const [i, j] of WAYS) { const k = `${x + i},${y + j}`; if (!area.has(k) && !blocked(a.st, f, [], x + i, y + j)) { area.set(k, 1); q.push([x + i, y + j]); } }
    const near = (o) => area.has(`${o.q},${o.r}`) || o.t !== 'pad' && WAYS.some(([i, j]) => area.has(`${o.q + i},${o.r + j}`)), key = JSON.stringify([q.map(([x, y]) => y * f.w + x).sort((u, v) => u - v)[0], tideOf(a.st, f), a.st.flag]); if (seen.has(key)) continue; seen.add(key); if (near(target)) return done(a.first);
    for (const o of f.things) { if (o.t === 'pad' && near(o)) { const e = fly(a.st, f, o); if (e && !area.has(`${e.q},${e.r}`)) list.push({ st: copy(a.st), at: [e.q, e.r], first: a.first || o }); } if (!(o.t === 'valve' || o.t === 'plug' || o.t === 'vane' || o.t === 'mirror' || o.t === 'horn') || !near(o)) continue; const b = copy(a.st), r = use({ gold: 0, dun: { [f.d.id]: b } }, f, o, () => {}); if (r && !(r.kind === 'shout' && !r.open.length)) list.push({ st: b, at: WAYS.map(([i, j]) => [o.q + i, o.r + j]).find(([x, y]) => area.has(`${x},${y}`)) || a.at, first: a.first || o }); }
  }
  return done(undefined);
}
// 星の橋の階: 二回 まちがえたら、つぎに わたる橋を さす
const starAim = (st, f, p, go) => { if (!tied(st, f) && (st.flag[`${f.i}miss`] || 0) > 1) { const at = cellOf(f, p.x, p.z), on = spanAt(f, ...at), isle = on < 0 ? isleAt(f, ...at) : -1, i = isle < 0 ? -1 : plan(st, f, isle); if (i >= 0) { const s = f.spans[i], e = s.cells[Math.floor(s.cells.length / 2)]; return posOf(f, ...e); } } const g = f.things.find((o) => o.main && o.ward && !isOpenGate(st, f, o)); return tied(st, f) && g && go !== g && p.z > g.z ? { x: g.x, z: g.z } : { x: go.x, z: go.z }; };
// 地図の星: 物語のボスが待つ階へ。鍵・灯り・番人など、いま道をふさぐ物が わかれば それを指す
export function aim(s, p, goal) {
  const f = floorOf(p.x, p.z), st = fix(s, f.d.id), home = () => (st.boss && f.things.find((o) => o.t === 'lift')) || f.things.find((o) => o.t === 'up');
  if (starry(f)) { const g = goal && floorOf(goal.x, goal.z); return starAim(st, f, p, g === f ? goal : g && g.d === f.d && g.i > f.i ? f.things.find((o) => o.t === 'down') : home()); }
  if (wet(f) || windy(f) || noisy(f)) { const g = goal && floorOf(goal.x, goal.z), at = cellOf(f, p.x, p.z), on = canWalk(f, cellAt(f, ...at)) ? at : cellOf(f, ...Object.values(near(f, p.x, p.z))), gate = f.things.find((o) => o.main && o.ward && !isOpenGate(st, f, o)), go = g === f ? null : g && g.d === f.d && g.i > f.i ? f.things.find((o) => o.t === 'down') : home(); if (!go) return { x: goal.x, z: goal.z }; let w = route(st, f, on, go); if (w === undefined && gate) w = route(st, f, on, gate) || gate; const o = w || go; return { x: o.x, z: o.z }; }
  if (goal) { const g = floorOf(goal.x, goal.z); if (g === f) return { x: goal.x, z: goal.z }; if (!g || g.d !== f.d || g.i < f.i) { const u = f.things.find((o) => o.t === 'up'); return { x: u.x, z: u.z }; } } else { const u = f.things.find((o) => o.t === 'up'); return { x: u.x, z: u.z }; }
  const shut = f.things.filter((o) => o.main && (o.t === 'gate' || o.t === 'lock') && !isOpenGate(st, f, o));
  if (shut.length) { const g = shut[0]; if (g.t === 'lock' && !st.keys) { const k = f.things.find((o) => o.key && !st.got.includes(o.id)); if (k) return { x: k.x, z: k.z }; } const l = f.things.find((o) => o.flag === g.flag && (o.t === 'lamp' || o.t === 'lever' || o.t === 'plate') && !st.got.includes(o.id)); if (l) return { x: l.x, z: l.z }; return { x: g.x, z: g.z }; }
  const e = f.things.find((o) => o.t === 'down'); return e ? { x: e.x, z: e.z } : { x: f.d.x, z: p.z };
}
export const allChests = (id) => DUNS[id].floors.flatMap((f) => f.things.filter((o) => o.t === 'chest'));
// その階の戦いの舞台。氷の階は 氷の間
export const themeOf = (f) => (f.tint === 'ice' ? 'icecave' : f.d.theme);
