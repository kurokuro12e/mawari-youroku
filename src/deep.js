// あわいの大空洞。立ち岩の金のひびからおりる、地の底の国。大地の主が眠っている。場所と形の決まりだけ（画面を持たず、テストからも使う）
// めぐり島と同じ座標の、ずっと西（x=-1500 のあたり）に置いてある
export const CX = -1500, onDeep = (x) => x < -1300 && x > -1800;
export const HOLE = { x: 54, z: -121.5 };                            // 野にある、金のひび
export const at = (x, z) => ({ x: CX + x, z });
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// 歩ける所。[x0, z0, x1, z1, 半径]。南の入り口から、まがった坂をおりて、まん中の広間、北の祭壇へ
export const WAYS = [[0, 60, 0, 60, 5], [0, 58, 7, 49, 2.6], [7, 49, -6, 37, 2.6], [-6, 37, 0, 24, 2.8], [0, 0, 0, 0, 23], [0, -20, 0, -38, 3.2], [0, -51, 0, -51, 14]];
export const EXIT = { x: 0, z: 63 }, START = { x: 0, z: 59.5 }, STEPS_Z = -24.5, ALTAR = { x: 0, z: -55 }, FRONT = { x: 0, z: -43.5 };
// 四季の柱
export const PILLARS = [{ id: 'haru', x: 13.5, z: 9, c: 0xff8fc0 }, { id: 'natsu', x: -13.5, z: 9, c: 0x6fe04a }, { id: 'aki', x: -13.5, z: -9, c: 0xff8a2a }, { id: 'fuyu', x: 13.5, z: -9, c: 0x9fe0ff }];
const SOLID = [...PILLARS.map((p) => [p.x, p.z, 1.9]), [-3.1, -25, 0.95], [3.1, -25, 0.95]];
const near = (x, z, [ax, az, bx, bz]) => { const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz, t = l ? Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / l)) : 0; return [ax + dx * t, az + dz * t]; };
// 歩ける所の外へ、どれだけ出ているか（内がわは 0 より小さい）
export const outside = (x, z) => WAYS.reduce((m, w) => { const [cx, cz] = near(x, z, w); return Math.min(m, Math.hypot(x - cx, z - cz) - w[4]); }, 1e9);
// 床の高さ。入り口は高く、広間は底、祭壇は少し高い
export const deepY = (x, z) => 12 * sm(24, 55, z) + 3.2 * sm(-24.5, -37, z);
// lamps: ともった柱の数（0〜4）。そろうまで、祭壇への道は とじている
export function resolve(p, r = 0.36, lamps = 4, beast = false) {
  let x = p.x - CX, { z } = p; const push = (cx, cz, m) => { const dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz); if (d < m) { if (d > 1e-4) { x = cx + dx / d * m; z = cz + dz / d * m; } else x += m; } };
  for (let k = 0; k < 2; k++) {
    let best = 1e9, to = null; for (const w of WAYS) { const [cx, cz] = near(x, z, w), d = Math.hypot(x - cx, z - cz), m = w[4] - r; if (d <= m) { to = null; break; } if (d - m < best) { best = d - m; to = [cx + (x - cx) / d * m, cz + (z - cz) / d * m]; } } if (to) [x, z] = to;
    for (const [cx, cz, m] of SOLID) push(cx, cz, m + r); if (beast) push(ALTAR.x, ALTAR.z, 5.6); if (lamps < 4 && z < STEPS_Z + 1.4) z = STEPS_Z + 1.4;
  }
  p.x = CX + x; p.z = z; return p;
}
export const areaOf = (x, z) => (z > 26 ? 'あわいの坂' : z > -24 ? '四季の広間' : z > -37 ? '大地の門' : '大地の祭壇');
export function reach(p, opened) {
  if (onDeep(p.x)) { const d = Math.hypot(p.x - CX - EXIT.x, p.z - EXIT.z); return d < 1.9 ? { kind: 'rise', text: 'のぼる', d } : null; }
  const d = Math.hypot(p.x - HOLE.x, p.z - HOLE.z); return opened && d < 3.3 ? { kind: 'fall', text: 'おりる', d } : null;
}
export const enter = () => ({ ...at(START.x, START.z), rot: Math.PI }), leave = () => ({ x: HOLE.x, z: HOLE.z + 3.4, rot: 0 });
