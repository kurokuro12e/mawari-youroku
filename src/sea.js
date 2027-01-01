// 章ごとに船でわたる島。場所・地形・住人・野の妖・島の強者「輪守（わもり）」の決まりだけ（画面を持たず、テストからも使う）。見た目は seaview.js
// 島ごとの中身は lands/*.js。ここは、どの島にも共通の 地面・当たり・しらべる所の計算
import { kaze } from './lands/kaze.js';
import { hono } from './lands/hono.js';
import { yuki } from './lands/yuki.js';
import { hoshi } from './lands/hoshi.js';

export const LANDS = { kaze, hono, yuki, hoshi };
export const SEA = -0.7, DECK = -0.05, PIER = { z0: 41, z1: 58 }, START = { x: 0, z: 53, rot: Math.PI };
export const landAt = (x) => { if (x > -3200) return null; for (const l of Object.values(LANDS)) if (Math.abs(x - l.x) < 240) return l; return null; };
export const onSea = (x) => x < -3200 && !!landAt(x), at = (id, x, z) => ({ x: LANDS[id].x + x, z });
const lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const turned = (x, z, r, a, b) => [x + a * Math.cos(r) + b * Math.sin(r), z - a * Math.sin(r) + b * Math.cos(r)];

// 岸からの距離（正=陸）。島ごとに、大きさと でこぼこが ちがう
export function coast(l, x, z) { const [rx, rz] = l.size, [a, p, b, q] = l.wave, u = x / rx, v = (z + 1) / rz, t = Math.atan2(v, u); return (1 + a * Math.sin(3 * t + p) + b * Math.sin(5 * t + q) + 0.014 * Math.sin(9 * t) - Math.hypot(u, v)) * rx; }
// 川や溶岩の道からの距離
export const brook = (l, x, z) => { let d = 99; for (const s of l.brooks || []) for (let i = 1; i < s.length; i++) { const [a, b] = s[i - 1], [c, e] = s[i], u = c - a, v = e - b, t = Math.min(1, Math.max(0, ((x - a) * u + (z - b) * v) / (u * u + v * v))); d = Math.min(d, Math.hypot(x - a - u * t, z - b - v * t)); } return d; };
// 段々の台地。t.z(x)=がけの線 t.h=高さ t.gate=坂のまん中 t.w=坂の幅の半分
const step = (t, x, z) => { const c = t.z(x), g = 1 - sm(t.w, t.w + 1.3, Math.abs(x - t.gate)); return t.h * ((1 - g) * sm(c + 0.75, c - 0.75, z) + g * sm(c + 7.5, c - 5.5, z)); };
export function land(l, x, z) {
  const e = coast(l, x, z); let h = 0; for (const t of l.steps || []) h += step(t, x, z); for (const [cx, cz, k, r] of l.hills || []) h += k * Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / r);
  for (const [cx, cz, r, d] of l.pits || []) h -= d * sm(r + 1.6, r - 1.2, Math.hypot(x - cx, z - cz));
  h += 0.2 * (1 + Math.sin(x * 0.19 + 1) * Math.cos(z * 0.16)) * (l.flat || []).reduce((k, [cx, cz, r]) => k * sm(r, r + 5, Math.hypot(x - cx, z - cz)), 1);
  return -2.6 + 2.75 * sm(-7, 5, e) + h * sm(1.5, l.steep || 9, e) - (l.brooks ? 0.55 * sm(1.9, 0.8, brook(l, x, z)) : 0);
}
export const seaY = (wx, z) => { const l = landAt(wx), x = wx - l.x, h = land(l, x, z); for (const [bx, bz, w, d] of l.bridges || []) if (Math.abs(x - bx) < w + 0.1 && Math.abs(z - bz) < d) { const k = (z - bz) / d; return lerp(land(l, bx, bz - d - 0.3), land(l, bx, bz + d + 0.3), (k + 1) / 2) + 0.06 + 0.30 * Math.cos(k * Math.PI / 2); } return Math.abs(x) < 1.5 && z > PIER.z0 && z < PIER.z1 + 0.5 ? Math.max(h, DECK) : h; };

// 当たり。建物・小道具・木・石を、島ごとに 一度だけ まとめる
export function solids(l) {
  return (l.solid ??= [...l.build.flatMap(([, x, z, r, s]) => s.map(([a, b, m]) => [...turned(x, z, r, a, b), m])), ...(l.props || []).filter((p) => p[4]).map(([, x, z, , m]) => [x, z, m]), ...(l.trees || []).map(([x, z, k]) => [x, z, 0.42 * k]), ...(l.rocks || []).map(([x, z, k]) => [x, z, 1.25 * k])]);
}
export const people = (l) => l.people.map((p) => ({ ...p, ...at(l.id, p.lx, p.z), stay: true, sea: l.id }));
export function resolve(p, r = 0.36) {
  const l = landAt(p.x); let x = p.x - l.x, { z } = p;
  for (let k = 0; k < 2; k++) {
    for (const [cx, cz, m] of solids(l)) { const dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz), w = m + r; if (d < w) { x = d > 1e-4 ? cx + dx / d * w : cx + w; z = d > 1e-4 ? cz + dz / d * w : cz; } }
    for (const q of [...l.people, { lx: l.master.lx, z: l.master.z }]) { const dx = x - q.lx, dz = z - q.z, d = Math.hypot(dx, dz), w = 0.3 + r; if (d < w) { x = q.lx + (dx / d || 0) * w; z = q.z + (dz / d || 1) * w; } }
    for (const t of l.steps || []) { const c = t.z(x), d = z - c, m = 1.0 + r; if (Math.abs(d) < m) { if (Math.abs(x - t.gate) < t.w + 0.5) x = t.gate + Math.max(r - t.w - 0.2, Math.min(t.w + 0.2 - r, x - t.gate)); else z = c + (d < 0 ? -m : m); } }
    for (const [cx, cz, m] of l.pits || []) { const dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz), w = m + 0.5 + r; if (d < w) { x = cx + (dx / d || 1) * w; z = cz + (dz / d || 0) * w; } }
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
  const l = landAt(p.x), x = p.x - l.x, { z } = p, d = (q) => Math.hypot(x - q.x, z - q.z); if (Math.hypot(x, z - 55.5) < 2.4) return l.gate ? { kind: 'knot', text: '扉を くぐる', d: 1 } : { kind: 'boat', text: '船にのる', d: 1 };
  if (l.rest && d(l.rest) < (l.rest.r || 1.6)) return { kind: 'searest', text: l.rest.act, d: d(l.rest) };
  const q = l.looks.find((o) => d(o) < (o.r || 1.7)); return q ? { kind: 'tell', lines: q.lines, text: 'しらべる', d: d(q) } : null;
}
// 本島の野に立つ「むすび扉」。くぐると、遠い土地へ着く。扉の前へ もどる時は front
export const GATES = Object.values(LANDS).filter((l) => l.gate).map((l) => ({ id: l.id, name: l.name, ...l.gate }));
export const front = (id) => { const g = LANDS[id].gate; return { x: g.x + Math.sin(g.rot) * 2.6, z: g.z + Math.cos(g.rot) * 2.6, rot: g.rot }; };
// カメラと主人公の間に、大きな建物や がけがあるか
export function hides(x0, y0, z0, x1, y1, z1) {
  const l = landAt(x0), t = (l.tall ??= l.build.flatMap(([, x, z, r, s, top]) => s.map(([a, b, m]) => [...turned(x, z, r, a, b), m + 0.7, top || 5.2])));
  for (let i = 2; i <= 10; i++) { const k = i / 10, x = x0 + (x1 - x0) * k - l.x, y = y0 + (y1 - y0) * k, z = z0 + (z1 - z0) * k, g = land(l, x, z); if (y < g + 0.35 || t.some(([a, b, m, top]) => y < g + top && Math.hypot(x - a, z - b) < m)) return true; } return false;
}
// 野の妖。物語でその島へ渡れる章より 前には だれも行けないので、いつでも いる
export const WILDS = Object.values(LANDS).flatMap((l) => l.wilds.map(([kind, x, z, lv, move, foes, more], i) => ({ id: `${l.id}${i}`, kind, ...at(l.id, x, z), lv, move, foes: foes || [kind], sea: l.id, ...more })));

// ---- 輪守。島ごとの強者。6体の輪を、自分のくせで回す。勝つと「しるし」がもらえ、カギマスターランクの課題になる
export const MASTERS = Object.values(LANDS).map((l) => ({ land: l.id, ...l.master, ...at(l.id, l.master.lx, l.master.z) }));
export const masterOf = (id) => MASTERS.find((m) => m.id === id);
export const beaten = (s, id) => s.masters?.[id] || 0;
// 再戦は、こちらの隊に合わせて 強くなる（はじめの強さよりは下がらない）
export const rematch = (s, m, team) => (beaten(s, m.id) ? Math.max(m.lv + 3, Math.min(60, team)) : m.lv);
export function winMaster(s, id) { const m = masterOf(id), n = ((s.masters ??= {})[id] || 0) + 1; s.masters[id] = n; const first = n === 1; if (first) s.gold += m.gold; else s.gold += Math.round(m.gold * 0.3); return { first, n, gold: first ? m.gold : Math.round(m.gold * 0.3) }; }
