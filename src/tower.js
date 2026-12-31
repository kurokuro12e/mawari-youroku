// 六灯の塔の中。灯りをともしながら4つの階をのぼり、頂上で大風のヌシと戦う。場所と仕掛けの決まりだけ（画面を持たず、テストからも使う）
// めぐり島と同じ座標の、ずっと西（x=-1000 のあたり）に、階ごとに離して置いてある
export const TX = -1000, GAP = 90, R = 15, onTower = (x) => x < -820 && x > -1300;
// 階のまん中と、中での位置（まん中が 0,0。南=+z から入り、北=-z の階段でのぼる）
export const FLOORS = [
  { id: 'f1', name: '1かい・灯りの間', r: R },
  { id: 'f2', name: '2かい・大風の間', r: R },
  { id: 'f3', name: '3かい・回り橋の間', r: R },
  { id: 'f4', name: '4かい・番人の間', r: R },
  { id: 'top', name: '頂上', r: 13.2, open: true },
].map((f, i) => ({ ...f, i, x: TX, z: -i * GAP }));
export const floorAt = (x, z) => FLOORS[Math.max(0, Math.min(FLOORS.length - 1, Math.round(-z / GAP)))];
export const at = (i, x, z) => ({ x: TX + x, z: FLOORS[i].z + z });
export const DOWN = { x: 0, z: 12.6 }, UP = { x: 0, z: -12.6 }, EXIT = { x: 0, z: 11.6 };      // 下り口と、のぼり階段の前
export const GATE = { x: 2, z: -84.1 };                               // 野にある、塔の入り口の前。大階段をのぼった所
// 低い石の壁 [x0, z0, x1, z1]
export const WALLS = [
  [[-14.6, 6.4, 4.5, 6.4], [-4.5, 0, 14.6, 0], [-14.6, -6.6, 5.2, -6.6], [-4.5, 0, -4.5, 3.2], [5.2, -6.6, 5.2, -3.4], [-5.6, -10.4, -5.6, -14]],
  [[-8, 7.2, 14, 7.2], [-14, 0.4, 8, 0.4], [-8, -6.4, 14, -6.4]],
  [],
  [[-14.4, -5.4, -3.2, -5.4], [3.2, -5.4, 14.4, -5.4]],
  [],
];
export const PILLARS = [
  [[-9.5, 10.2], [4.0, 9.2], [10, -10], [0.4, -3.3]],
  [[4.2, 3.9], [-2.4, 3.6], [-8.4, 3.6], [-3.4, -3.0], [3.4, -3.0], [9.6, -3.0], [-10, 11], [9.5, 11], [8.2, -10.6]],
  [],
  [[-10, 9.5], [10, 9.5], [-6, -9.5], [6, -9.5]],
  [],
];
// 六つの灯り。1つの階の灯りがともると、その階の とびらがひらく
export const LAMPS = [
  { id: 'l1', f: 0, x: -11.6, z: 3.2 }, { id: 'l2', f: 0, x: -8.9, z: -9.0 }, { id: 'l3', f: 1, x: -11.6, z: 3.8 }, { id: 'l4', f: 1, x: 12, z: -3.2 }, { id: 'l5', f: 2, x: 12.2, z: 0 }, { id: 'l6', f: 2, x: -12.2, z: 0 },
];
export const CHESTS = [
  { id: 'c1', f: 0, x: 12.2, z: -3.4, gold: 60 }, { id: 'c2', f: 1, x: 12, z: 3.6, item: 'kizu', n: 2 }, { id: 'c3', f: 2, x: 9.9, z: -2.1, item: 'dango', n: 2 }, { id: 'c4', f: 3, x: 11, z: 1.4, item: 'kizu', n: 3 },
];
export const SPRING = { f: 3, x: -8.6, z: 2.6 }, LIFT = [{ f: 0, x: 8.6, z: 9.9 }, { f: 3, x: 8.2, z: 6.6 }];
// ---- 2かいの風。帯ごとに、時間をずらして 西から東へふく。柱の東がわは、かげになる
export const LANES = [{ z0: 0.8, z1: 6.8, at: 0 }, { z0: -6.0, z1: 0, at: 2.6 }], BLOW = { all: 5.2, on: 2.3, warn: 0.8, v: 6.6 };
export const blow = (k, t) => { const q = (t + LANES[k].at) % BLOW.all; return q < BLOW.on ? 1 : q > BLOW.all - BLOW.warn ? 0.2 : 0; };   // 1=ふいている 0.2=もうすぐ
export const laneAt = (x, z) => LANES.findIndex((l) => z > l.z0 && z < l.z1 && Math.abs(x) < 14);
export const shaded = (x, z) => PILLARS[1].some(([px, pz]) => x > px - 0.3 && x < px + 3.6 && Math.abs(z - pz) < 1.15);
// ---- 3かいの回り橋。まん中の台から、直角に2本の橋がのびる。state k: k と k+1 の島へ（0=南 1=東 2=北 3=西）
export const ISLES = [[0, 11], [11, 0], [0, -11], [-11, 0]], IR = 3.5, HUB = 3.3, BRIDGE_W = 1.05;
export const LEVERS = [{ x: 2.2, z: 11.4, i: 0 }, { x: 11.4, z: 2.2, i: 1 }, { x: -2.2, z: -11.4, i: 2 }, { x: -11.4, z: -2.2, i: 3 }];
const ways = (k) => [...ISLES.map(([x, z]) => [x, z, x, z, IR]), [0, 0, 0, 0, HUB], ...[k, k + 1].map((i) => { const [x, z] = ISLES[i % 4]; return [0, 0, x, z, BRIDGE_W]; })];
// 橋の絵の向き。0で南と東。舵を回すたび、南→東→北 の向きへまわる（上の ways と同じ向き）
export const turn = (s) => fix(s).arm * Math.PI / 2;
export const spans = (s) => [0, 1].map((k) => ISLES[(fix(s).arm + k) % 4]);      // いま橋がのびている島
// 部屋のふちに張り出した柱（絵は tools/blender/tower.py の shell_room）
export const RIBS = [...Array(12)].map((_, i) => { const a = (i + 0.5) * Math.PI / 6; return [(R - 0.1) * Math.cos(a), (R - 0.1) * Math.sin(a)]; });
export const joined = (k, i) => i === k % 4 || i === (k + 1) % 4;
const near = (x, z, [ax, az, bx, bz]) => { const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz, t = l ? Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / l)) : 0; return [ax + dx * t, az + dz * t]; };

export const fix = (s) => { const t = (s.tower ??= {}); for (const k of ['lamps', 'chests']) if (!Array.isArray(t[k])) t[k] = []; t.arm = Number.isInteger(t.arm) ? t.arm % 4 : 2; t.lift = !!t.lift; t.gate = !!t.gate; return t; };
export const canEnter = (s) => s.quest.nushi.step >= 1;
export const lit = (s, f) => LAMPS.filter((l) => l.f === f).every((l) => fix(s).lamps.includes(l.id));
// のぼり階段のとびらが、ひらいているか
export const open = (s, f) => (f === 3 ? fix(s).gate && [0, 1, 2].every((k) => lit(s, k)) : f < 3 && lit(s, f));
export function light(s, l) { const t = fix(s); if (t.lamps.includes(l.id)) return null; t.lamps.push(l.id); return { n: t.lamps.length, all: LAMPS.length, open: lit(s, l.f) }; }
export function openChest(s, c, add) { const t = fix(s); if (t.chests.includes(c.id)) return null; t.chests.push(c.id); if (c.gold) s.gold += c.gold; else add(s, c.item, c.n); return c; }
// 壁・柱・階のふちで止まる。p は世界の座標
export function resolve(p, r, s) {
  const f = floorAt(p.x, p.z); let x = p.x - f.x, z = p.z - f.z;
  if (f.i === 2) {                                               // 島と橋の上だけを歩ける
    let best = 1e9, to = null; for (const w of ways(s ? fix(s).arm : 0)) { const [cx, cz] = near(x, z, w), d = Math.hypot(x - cx, z - cz), m = w[4] - (w[4] > 2 ? r * 0.7 : 0.25); if (d <= m) { to = null; break; } if (d - m < best) { best = d - m; to = [cx + (x - cx) / d * m, cz + (z - cz) / d * m]; } }
    if (to) [x, z] = to;
  }
  const push = (cx, cz, m) => { const dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz); if (d < m) { if (d > 1e-4) { x = cx + dx / d * m; z = cz + dz / d * m; } else x += m; } };
  for (let k = 0; k < 2; k++) {
    for (const w of WALLS[f.i]) push(...near(x, z, w), 0.42 + r);
    for (const [a, b] of PILLARS[f.i]) push(a, b, 0.72 + r);
    for (const l of LAMPS) if (l.f === f.i) push(l.x, l.z, 0.5 + r); for (const c of CHESTS) if (c.f === f.i) push(c.x, c.z, 0.6 + r);
    if (f.i === SPRING.f) push(SPRING.x, SPRING.z, 1.7 + r); if (f.i === 2) for (const l of LEVERS) push(l.x, l.z, 0.3 + r);
    const d = Math.hypot(x, z), m = f.r - 0.5 - r; if (d > m) { x *= m / d; z *= m / d; }
  }
  p.x = x + f.x; p.z = z + f.z; return p;
}
// 手のとどく仕掛け
export function reach(s, p) {
  const f = floorAt(p.x, p.z), x = p.x - f.x, z = p.z - f.z, t = fix(s), d = (q) => Math.hypot(q.x - x, q.z - z);
  if (f.i < 4 && d(UP) < 1.9) return { kind: 'up', f: f.i, text: open(s, f.i) ? 'のぼる' : 'しらべる' };
  if (f.i === 4 ? d(EXIT) < 3.4 : d(DOWN) < 1.7) return { kind: 'down', f: f.i, text: f.i ? 'おりる' : 'でる' };
  const l = LAMPS.find((q) => q.f === f.i && d(q) < 1.9 && !t.lamps.includes(q.id)); if (l) return { kind: 'lamp', o: l, text: 'ともす' };
  const c = CHESTS.find((q) => q.f === f.i && d(q) < 1.9 && !t.chests.includes(q.id)); if (c) return { kind: 'chest', o: c, text: 'あける' };
  if (f.i === 2) { const v = LEVERS.find((q) => d(q) < 1.6); if (v) return { kind: 'lever', o: v, text: 'まわす' }; }
  if (f.i === SPRING.f && d(SPRING) < 3) return { kind: 'spring', text: 'のむ' };
  const e = LIFT.find((q) => q.f === f.i && d(q) < 1.5); if (e && (t.lift || f.i)) return { kind: 'lift', f: f.i, text: 'のる' };
  return null;
}
// 地図の星: つぎに行く所
export function aim(s, p) { const f = floorAt(p.x, p.z).i; if (f === 4) return s.quest.nushi.step === 2 ? at(4, EXIT.x, EXIT.z) : at(4, 0, -3.4); const l = f < 3 && LAMPS.find((q) => q.f === f && !fix(s).lamps.includes(q.id)); return l ? at(f, l.x, l.z) : at(f, UP.x, UP.z); }
