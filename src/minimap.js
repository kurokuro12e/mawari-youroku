// 地図。小さい地図は主人公のまわり、ふれると島ぜんぶを大きく出す
import { G, MARKS } from './land.js';
import { FLOORS, floorAt, onTower, TX } from './tower.js';
import { IG, LANDS, OX, onIsle } from './isle.js';
// 今いる島の、地図のまん中と広さ
const area = (x, z) => (onTower(x) ? { G: { x0: TX - 20, z0: floorAt(x, z).z - 20 }, cx: TX, cz: floorAt(x, z).z, size: 34, k: 16, tower: true, isle: false } : onIsle(x) ? { G: IG, cx: OX, cz: 0, size: 166, isle: true } : { G, cx: 0, cz: -66, size: 252, isle: false });
const here = (m, a) => !a.tower && !!m.isle === a.isle, same = (o, a) => onTower(o.x) === !!a.tower && onIsle(o.x) === a.isle && (!a.tower || Math.abs(o.z - a.cz) < 30);

const INK = '#2a1626', K = 4;                                      // K = 地図の絵の細かさ（1mあたり）
const badge = { town: '#e2573f', tower: '#6a56b8', tree: '#1f8a4c', ring: '#8a7d9c', light: '#1f8f98', lake: '#2f7fd0', rocks: '#7d7a94', mill: '#c07a35', flower: '#e0609a', port: '#2f7fd0', port2: '#2f7fd0', yashiro: '#e07a1e', kumoi: '#d99a12', haguruma: '#4a4f86', ...Object.fromEntries(LANDS.map((l) => [l.id, l.badge])) };
const FEATHER = 'M20 2C10 2 4 8 4 16l-2 5 2 1 2-4c8 1 14-5 14-16zM7 15c2-4 5-7 9-9-3 4-6 7-9 9z', BOAT = 'M11 2v12H4zM13 4l7 10h-7zM2 16h20l-4 6H6z';
// 目印の絵。24×24の中に白で描く
const ICON = {
  yashiro: 'M12 7a5 5 0 1 0 .01 0zM11 1h2v4h-2zM11 19h2v4h-2zM1 11h4v2H1zM19 11h4v2h-4zM4 5.400 5.400 4l2.800 2.800-1.400 1.400zM15.800 17.200l1.400-1.400L20 18.600 18.600 20zM18.600 4 20 5.400l-2.800 2.800-1.400-1.400zM4 18.600l2.800-2.800 1.400 1.400L5.400 20z', kumoi: 'M6 19a4.500 4.500 0 0 1-.500-9 6.500 6.500 0 0 1 12.400-1.500A5.300 5.300 0 0 1 18 19z',
  haguruma: 'M10 1h4l.600 3 2 .900L19.200 3.200 21.500 6 19.800 8.500l.600 2 2.600.800v3.400l-3 .800-.900 1.900 1.500 2.600-2.700 2.400-2.500-1.600-1.900.700L12.500 23h-3l-.800-2.900-2-.900L4 20.800 1.800 18l1.600-2.600-.700-1.900L0 12.800V9.500l2.800-.800.900-2L2.200 4.200 5 2l2.500 1.500 2-.700zM12 8.500a3.500 3.500 0 1 0 .01 0z',
  town: 'M12 3 2.500 11h3v9h13v-9h3zM10 20v-5h4v5z', tower: 'M12 1l6 6H6zM8 8h8l1.500 14h-11zM10.800 12v4h2.400v-4z', tree: 'M12 2a6 6 0 0 1 5.500 8A5 5 0 0 1 15 18h-1.500v4h-3v-4H9a5 5 0 0 1-2.500-8A6 6 0 0 1 12 2z',
  ring: 'M12 2a9.500 9.500 0 1 0 .01 0zM12 7a4.700 4.700 0 1 1-.01 0z', light: 'M9 2h6l1 4H8zM8.800 7.500h6.400L17 22H7zM1.500 3l5 1.500v1L1.500 7zM22.500 3l-5 1.500v1l5 1.500z', lake: 'M2 8c3-4 5 3 9 0s6 3 11 0v4c-5 3-7-3-11 0s-6-3-9 0zM2 15c3-4 5 3 9 0s6 3 11 0v4c-5 3-7-3-11 0s-6-3-9 0z',
  rocks: 'M2 21 6 11l3-2 2 3 2-10 5 2 4 17z', mill: 'M10.800 11 4 5l3-3 5 7.500L18 2l3 3-6.500 6 6.500 6-3 3-6-7.500L7 20l-3-3z', flower: 'M12 8.500a4 4 0 1 1 3.300 2.400 4 4 0 1 1-1.300 4.200 4 4 0 1 1-4 0 4 4 0 1 1-1.300-4.200A4 4 0 1 1 12 8.500z',
};
const path = {}; const icon = (id) => (path[id] ??= new Path2D(ICON[id] || (id.startsWith('port') ? BOAT : FEATHER)));
function mark(g, id, x, y, r) {
  g.save(); g.translate(x, y); g.lineWidth = r * 0.24; g.fillStyle = badge[id]; g.strokeStyle = INK; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.stroke();
  g.lineWidth = r * 0.12; g.strokeStyle = '#fff'; g.beginPath(); g.arc(0, 0, r * 0.88, 0, 7); g.stroke();
  const s = r * 1.24 / 24; g.scale(s, s); g.translate(-12, -12); g.fillStyle = '#fff'; g.fill(icon(id), 'evenodd'); g.restore();
}
function star(g, x, y, r, t) {                                     // もくてきの場所
  const q = r * (1 + 0.10 * Math.sin(t * 5)); g.save(); g.translate(x, y); g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, d = i % 2 ? q * 0.5 : q; g.lineTo(Math.cos(a) * d, Math.sin(a) * d); } g.closePath();
  g.lineJoin = 'round'; g.lineWidth = r * 0.62; g.strokeStyle = INK; g.stroke(); g.lineWidth = r * 0.26; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = '#ff3b30'; g.fill(); g.restore();
}
function doubt(g, x, y, r, c, t) {
  if (t) for (const k of [(t * 0.55) % 1, (t * 0.55 + 0.5) % 1]) { g.globalAlpha = 0.75 * (1 - k); g.strokeStyle = c; g.lineWidth = r * 0.26; g.beginPath(); g.arc(x, y, r * (1 + k * 1.15), 0, 7); g.stroke(); } g.globalAlpha = 1;
  g.fillStyle = '#2a1640'; g.strokeStyle = INK; g.lineWidth = r * 0.5; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.fill(); g.strokeStyle = c; g.lineWidth = r * 0.24; g.stroke();
  g.fillStyle = c; g.font = `900 ${r * 1.5}px Mawari, sans-serif`; g.textAlign = 'center'; g.fillText('？', x, y + r * 0.55);
}
function you(g, x, y, rot, yaw, u) {                                // 主人公: 見ている方の扇と、体の向きの矢印
  g.save(); g.translate(x, y); g.save(); g.rotate(-yaw); const f = g.createRadialGradient(0, 0, 0, 0, 0, 46 * u); f.addColorStop(0, '#fffc'); f.addColorStop(1, '#fff0'); g.fillStyle = f; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 46 * u, -Math.PI / 2 - 0.5, -Math.PI / 2 + 0.5); g.fill(); g.restore();
  g.rotate(-rot + Math.PI); g.lineJoin = 'round'; g.beginPath(); g.moveTo(0, -15 * u); g.lineTo(11 * u, 11 * u); g.lineTo(0, 5 * u); g.lineTo(-11 * u, 11 * u); g.closePath();
  g.lineWidth = 9 * u; g.strokeStyle = INK; g.stroke(); g.lineWidth = 5 * u; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = '#ffb400'; g.fill(); g.restore();
}
// 塔の中の仕掛け。灯り・宝箱・階段・いやしの水・のぼり台・舵
const SIGNS = { lamp: 'M12 1c5 6 7 9 7 13a7 7 0 0 1-14 0c0-3 2-5 3-7 1 2 2 2 2 2 1-3 0-5 2-8z', chest: 'M3 10V8a5 5 0 0 1 5-5h8a5 5 0 0 1 5 5v2h-7V8h-4v2zM3 12h7v3h4v-3h7v8H3z', up: 'M3 21v-5h5v-5h5V6h5V2h4v19z', down: 'M12 22 3 12h6V2h6v10h6z', spring: 'M12 1c5 7 8 10 8 14a8 8 0 0 1-16 0c0-4 3-7 8-14z', lift: 'M12 1l8 9h-5v4H9v-4H4zM4 17h16v4H4z', lever: 'M12 2a10 10 0 1 0 .01 0zM12 6a6 6 0 1 1-.01 0zM11 2h2v20h-2zM2 11h20v2H2z' }, CS = { lamp: '#ff7a1e', chest: '#b8742e', up: '#2a9a5a', down: '#6a5a9a', spring: '#2f9ad6', lift: '#4a4f86', lever: '#8a5ac0' };
function thing(g, o, x, y, r) { g.save(); g.translate(x, y); g.fillStyle = o.off ? '#77718f' : CS[o.kind]; g.strokeStyle = INK; g.lineWidth = r * 0.26; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.stroke(); const s = r * 1.24 / 24; g.scale(s, s); g.translate(-12, -12); g.fillStyle = '#fff'; g.fill(path[o.kind] ??= new Path2D(SIGNS[o.kind]), 'evenodd'); g.restore(); }
// 大きい地図の、ふれた所にある名所
export function markAt(c, x, y, px = 0) {
  const a = area(px), b = c.getBoundingClientRect(), sc = Math.min(b.width / a.size, b.height / a.size); let best = 26, r = null;
  for (const m of MARKS) { if (!here(m, a)) continue; const d = Math.hypot(b.left + b.width / 2 + (m.x - a.cx) * sc - x, b.top + b.height / 2 + (m.z - a.cz) * sc - y); if (d < best) { best = d; r = m; } }
  return r;
}
export function drawMap(c, img, p, rot, yaw, marks, big, t = 0) {
  const b = c.getBoundingClientRect(), u = Math.min(devicePixelRatio || 1, 2), W = Math.round(b.width * u), H = Math.round(b.height * u); if (!W || !H) return;
  if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
  const A = area(p.x, p.z), G = A.G, K = A.k || 4, g = c.getContext('2d'), sc = big ? Math.min(W / A.size, H / A.size) : W / (A.tower ? 26 : 62), ox = big ? A.cx : p.x, oz = big ? A.cz : p.z;   // 小さい地図は横62m分
  const X = (x) => W / 2 + (x - ox) * sc, Z = (z) => H / 2 + (z - oz) * sc;
  g.fillStyle = A.tower ? '#1d1838' : '#2c74c8'; g.fillRect(0, 0, W, H); g.imageSmoothingEnabled = true;
  g.drawImage(img, X(G.x0), Z(G.z0), img.width / K * sc, img.height / K * sc);
  const dot = (x, z, col, r) => { g.fillStyle = col; g.strokeStyle = INK; g.lineWidth = 2.4 * u; g.beginPath(); g.arc(X(x), Z(z), r * u, 0, 7); g.fill(); g.stroke(); };
  for (const o of marks.things || []) thing(g, o, X(o.x), Z(o.z), (big ? 11 : 9) * u);
  if (!big && !A.tower) { for (const q of marks.blocks) { g.fillStyle = q.c; g.strokeStyle = INK; g.lineWidth = 2 * u; g.beginPath(); if (q.r) g.arc(X(q.x), Z(q.z), q.r * sc, 0, 7); else g.rect(X(q.x - q.w / 2), Z(q.z - q.d / 2), q.w * sc, q.d * sc); g.fill(); g.stroke(); } for (const n of marks.people) { const k = marks.asks?.(n.id); dot(n.x, n.z, k === 'done' ? '#7be05a' : k === 'new' ? '#ffc93a' : '#fff', k && k !== 'wait' ? 5 : 3.6); } }
  for (const o of marks.glints || []) { g.fillStyle = '#fff27a'; g.strokeStyle = '#c47a12'; g.lineWidth = u; g.beginPath(); g.arc(X(o.x), Z(o.z), (big ? 1.9 : 3.4) * u, 0, 7); g.fill(); g.stroke(); }
  for (const o of marks.haze || []) { g.font = `900 ${(big ? 12 : 19) * u}px Mawari, sans-serif`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 5 * u; g.strokeStyle = INK; g.strokeText('？', X(o.x), Z(o.z) + 6 * u); g.fillStyle = '#d9b8ff'; g.fillText('？', X(o.x), Z(o.z) + 6 * u); }
  for (const f of marks.foes) if (same(f, A)) dot(f.x, f.z, ['#a03be0', '#ffd84a', '#ff7a2a', '#d0106a'][f.k] || '#a03be0', (big ? 2.6 : 4.6) * (f.k > 1 ? 1.4 : 1));
  const edge = (x, z, m) => { const px = X(x), pz = Z(z), cx = Math.min(W - m, Math.max(m, px)), cz = Math.min(H - m, Math.max(m + (px > W - 36 * u && m < 36 * u ? 22 * u : 0), pz)); return [cx, cz, cx !== px || cz !== pz]; };
  const names = [];
  for (const m of MARKS) {
    if (!here(m, A)) continue;
    const near = Math.hypot(m.x - p.x, m.z - p.z), [x, z, off] = edge(m.x, m.z, 15 * u);
    if (!big && ((off && m.id !== 'town' && m.id !== 'tower' && m.id !== 'yashiro') || (m.id === 'town' && near < 26))) continue;     // 見えない所にある里と塔は、ふちに出す
    const known = !big || m.id === 'town' || marks.seen?.includes(m.id); const veil = marks.veiled?.(m.id); if (veil && !big) continue; g.globalAlpha = known ? 1 : 0.42; if (!veil) mark(g, m.id, x, z, (big ? 12 : off ? 11 : 14) * u); g.globalAlpha = 1; if (big) names.push([veil ? '？？？' : m.name, x, z, m.id]);
    if (veil && !marks.doubts?.some((o) => o.big && Math.hypot(o.x - m.x, o.z - m.z) < 2)) doubt(g, x, z, 9 * u, '#8d8aa8', 0);
  }
  for (const o of marks.doubts || []) if (same(o, A)) {     // ？: なにかいる所。大将は大きく脈うつ
    const [x, z, off] = edge(o.x, o.z, (o.big ? 17 : 12) * u); if (off && !(o.big && !big)) continue; if (off && Math.hypot(o.x - p.x, o.z - p.z) > 95) continue;
    doubt(g, big && !o.big ? x + 11 * u : x, big && !o.big ? z - 10 * u : z, (o.big ? (off ? 10 : 13) : big ? 7.5 : 10) * u, o.c, o.big ? t : 0);
  }
  for (const o of marks.goals) if (same(o, A)) { const [x, z, off] = edge(o.x, o.z, (big ? 14 : 36) * u); star(g, x, z, (big ? 8 : off ? 9 : 11) * u, t); }
  g.font = `900 ${12 * u}px Mawari, sans-serif`; g.textAlign = 'center'; g.lineJoin = 'round';
  for (const [n, x, z, id] of names) { const w = g.measureText(n).width / 2 + 4 * u, tx = id === 'mill' ? x - w - 15 * u : Math.min(W - w, Math.max(w, x)), dy = id === 'mill' ? 4 : 25; g.lineWidth = 4.5 * u; g.strokeStyle = '#fff'; g.strokeText(n, tx, z + dy * u); g.fillStyle = INK; g.fillText(n, tx, z + dy * u); }
  you(g, X(p.x), Z(p.z), rot, yaw, u * (big ? 0.85 : 1.1));
  if (marks.clock) {                                             // 左上に、時刻。太陽か月と、一日のどのあたりか
    const { part, at } = marks.clock, x = 17 * u, y = 17 * u, r = 11.5 * u, col = { day: ['#7fd0f7', '#ffd23a'], dusk: ['#f79a6c', '#ffe08a'], night: ['#23357c', '#fff0b0'], dawn: ['#f3b4c4', '#fff0c0'] }[part];
    g.lineWidth = 2.4 * u; g.strokeStyle = INK; g.fillStyle = col[0]; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke(); g.fillStyle = col[1]; g.beginPath(); g.arc(x, y, 5.4 * u, 0, 7); g.fill();
    if (part === 'night') { g.fillStyle = col[0]; g.beginPath(); g.arc(x + 2.8 * u, y - 1.8 * u, 4.8 * u, 0, 7); g.fill(); } else { g.strokeStyle = col[1]; g.lineWidth = 1.7 * u; for (let i = 0; i < 8; i++) { const a = i * 0.785; g.beginPath(); g.moveTo(x + Math.cos(a) * 7 * u, y + Math.sin(a) * 7 * u); g.lineTo(x + Math.cos(a) * 9 * u, y + Math.sin(a) * 9 * u); g.stroke(); } }
    g.strokeStyle = '#f2b638'; g.lineWidth = 2.6 * u; g.beginPath(); g.arc(x, y, r + 2.4 * u, -1.571, -1.571 + at * 6.283); g.stroke();
  }
  g.font = `900 ${11 * u}px Mawari, sans-serif`; g.fillStyle = INK; g.beginPath(); g.arc(W - 14 * u, 14 * u, 10 * u, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillText('北', W - 14 * u, 18 * u);
}
