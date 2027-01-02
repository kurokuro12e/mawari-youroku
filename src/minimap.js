// 地図。小さい地図は主人公のまわり、ふれると島ぜんぶを大きく出す
import { SKEW } from './weather.js';
import { G, MARKS } from './land.js';
import { SPAWNS } from './data.js';
import { FLOORS, floorAt, onTower, TX } from './tower.js';
import { HX, homeAt, indoors, onHome } from './homes.js';
import { IG, LANDS, OX, onIsle } from './isle.js';
import { YX, onYoi } from './yoi.js';
import { CX, onDeep } from './deep.js';
import { KX, onKuro } from './kuro.js';
import { landAt, onSea } from './sea.js';
import { CELL, FAR, floorOf, onDun } from './dun.js';
import { SEA, landmark, seaTile } from './mapart.js';
// 今いる島の、地図のまん中と広さ
const dunArea = (f) => ({ G: { x0: f.x0, z0: f.z0 }, cx: f.d.x, cz: -f.i * FAR, size: Math.max(f.w, f.h) * CELL + 4, k: 8, tower: true, dun: f, isle: false });
const area = (x, z) => (onDun(x) ? dunArea(floorOf(x, z)) : onHome(x) ? { G: { x0: HX - 7, z0: homeAt(x, z).z - 7 }, cx: HX, cz: homeAt(x, z).z, size: 11, k: 48, tower: true, home: true, isle: false } : onSea(x) ? { G: { x0: landAt(x).x - 125, z0: -165 }, cx: landAt(x).x, cz: -38, size: 236, k: 6, tower: true, sea: landAt(x), isle: false } : onKuro(x) ? { G: { x0: KX - 65, z0: -65 }, cx: KX, cz: 5, size: 108, k: 8, tower: true, kuro: true, isle: false } : onYoi(x) ? { G: { x0: YX - 65, z0: -65 }, cx: YX, cz: 10, size: 92, k: 8, tower: true, yoi: true, isle: false } : onDeep(x) ? { G: { x0: CX - 75, z0: -75 }, cx: CX, cz: 0, size: 146, k: 8, tower: true, deep: true, isle: false } : onTower(x) ? { G: { x0: TX - 20, z0: floorAt(x, z).z - 20 }, cx: TX, cz: floorAt(x, z).z, size: 34, k: 16, tower: true, isle: false } : onIsle(x) ? { G: IG, cx: OX, cz: 0, size: 166, isle: true } : { G, cx: 0, cz: -66, size: 252, isle: false });
const here = (m, a) => !a.tower && !!m.isle === a.isle, same = (o, a) => a.dun ? onDun(o.x) && floorOf(o.x, o.z) === a.dun : indoors(o.x) === !!a.tower && onHome(o.x) === !!a.home && onIsle(o.x) === a.isle && (!a.tower || onDeep(o.x) === !!a.deep && onYoi(o.x) === !!a.yoi && onKuro(o.x) === !!a.kuro && !onDun(o.x) && (landAt(o.x) || undefined) === a.sea && Math.abs(o.z - a.cz) < (a.sea ? 110 : a.deep || a.yoi || a.kuro ? 80 : 30));

const INK = '#2a1626', K = 7;                                      // K = 地図の絵の細かさ（1mあたり）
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
function star(g, x, y, r, t, side) {                                     // もくてきの場所
  const q = r * (1 + 0.10 * Math.sin(t * 5)); g.save(); g.translate(x, y); g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, d = i % 2 ? q * 0.5 : q; g.lineTo(Math.cos(a) * d, Math.sin(a) * d); } g.closePath();
  g.lineJoin = 'round'; g.lineWidth = r * 0.62; g.strokeStyle = INK; g.stroke(); g.lineWidth = r * 0.26; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = side ? '#19b8c9' : '#ff3b30'; g.fill(); g.restore();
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
const SIGNS = { lamp: 'M12 1c5 6 7 9 7 13a7 7 0 0 1-14 0c0-3 2-5 3-7 1 2 2 2 2 2 1-3 0-5 2-8z', chest: 'M3 10V8a5 5 0 0 1 5-5h8a5 5 0 0 1 5 5v2h-7V8h-4v2zM3 12h7v3h4v-3h7v8H3z', up: 'M3 21v-5h5v-5h5V6h5V2h4v19z', down: 'M12 22 3 12h6V2h6v10h6z', spring: 'M12 1c5 7 8 10 8 14a8 8 0 0 1-16 0c0-4 3-7 8-14z', lift: 'M12 1l8 9h-5v4H9v-4H4zM4 17h16v4H4z', pad: 'M2 7h11a3 3 0 1 0-3-3h2a1 1 0 1 1 1 1H2zM2 11h17a3 3 0 1 1-3 3h2a1 1 0 1 0 1-1H2zM2 16h9a3 3 0 1 1-3 3h2a1 1 0 1 0 1-1H2z', horn: 'M2 9h6l11-6v18L8 15H2zM20 9a4 4 0 0 1 0 6z', bell: 'M12 1a2 2 0 0 1 2 2c4 1 5 4 5 8 0 4 1 5 2 7H3c1-2 2-3 2-7 0-4 1-7 5-8a2 2 0 0 1 2-2zM9 19h6a3 3 0 0 1-6 0z', mirror: 'M12 1l8 5v9l-5 4v4H9v-4l-5-4V6zM7 13l7-8 2 1-8 10z', lever: 'M12 2a10 10 0 1 0 .01 0zM12 6a6 6 0 1 1-.01 0zM11 2h2v20h-2zM2 11h20v2H2z' }, CS = { lamp: '#ff7a1e', chest: '#b8742e', up: '#2a9a5a', down: '#6a5a9a', spring: '#2f9ad6', lift: '#4a4f86', lever: '#8a5ac0', horn: '#d98a1e', bell: '#e0a818', mirror: '#3a8ad8', pad: '#1f9a9a' };
function thing(g, o, x, y, r) { g.save(); g.translate(x, y); g.fillStyle = o.off ? '#77718f' : CS[o.kind]; g.strokeStyle = INK; g.lineWidth = r * 0.26; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.stroke(); const s = r * 1.24 / 24; g.scale(s, s); g.translate(-12, -12); g.fillStyle = '#fff'; g.fill(path[o.kind] ??= new Path2D(SIGNS[o.kind]), 'evenodd'); g.restore(); }
// ---- 大きい地図の見ている所。k=拡大、x,z=まん中
export const look = { k: 1, x: 0, z: 0, top: 0, bot: 0 };
const HEAD = 62, FOOT = 132, MORE = 2.5;                            // 上の見出しと、下の説明の高さ
export function openLook(top = 0, bot = 0) { Object.assign(look, { k: 1, top, bot }); }
export function zoomLook(p, on = look.k === 1) { look.k = on ? MORE : 1; look.x = p.x; look.z = p.z; }
export function dragLook(c, px, dx, dy) { const f = frame(c.getBoundingClientRect(), { x: px, z: look.z }, true, 1); look.x -= dx / f.sc; look.z -= dy / f.sc; }
// 画面のどこに、どの大きさで島をのせるか
function frame(b, p, big, u) {
  const A = area(p.x, p.z), W = b.width * u, H = b.height * u; if (!big) return { A, sc: W / (A.home ? 13 : A.dun ? 34 : A.deep ? 46 : A.sea ? 40 : A.tower ? 26 : 62), ox: A.home ? A.cx : p.x, oz: A.home ? A.cz + 0.1 : p.z, cx: W / 2, cy: H / 2 };   // 小さい地図は横62m分
  const head = HEAD + look.top, room = H - (head + FOOT + look.bot) * u, fit = Math.min(W / A.size, room / A.size), sc = fit * look.k, cy = head * u + room / 2; if (look.k === 1) return { A, sc, ox: A.cx, oz: A.cz, cx: W / 2, cy };
  const hx = Math.max(0, A.size / 2 - W / 2 / sc), hz = Math.max(0, A.size / 2 - room / 2 / sc); look.x = Math.min(A.cx + hx, Math.max(A.cx - hx, look.x)); look.z = Math.min(A.cz + hz, Math.max(A.cz - hz, look.z)); return { A, sc, ox: look.x, oz: look.z, cx: W / 2, cy };
}
// 島のある場所が、大きい地図では画面のどこか
export function spotOf(c, x, z) { const b = c.getBoundingClientRect(), f = frame(b, { x, z }, true, 1); return [b.left + f.cx + (x - f.ox) * f.sc, b.top + f.cy + (z - f.oz) * f.sc]; }
// 大きい地図の、ふれた所にある名所
export function markAt(c, x, y, px = 0) {
  const b = c.getBoundingClientRect(), f = frame(b, { x: px, z: 0 }, true, 1); let best = 30, r = null;
  for (const m of MARKS) { if (!here(m, f.A)) continue; const d = Math.hypot(b.left + f.cx + (m.x - f.ox) * f.sc - x, b.top + f.cy + (m.z - f.oz) * f.sc - y); if (d < best) { best = d; r = m; } }
  return r;
}
const LANDNAMES = [['かざおとの森', -70, -99], ['こかげの森', 86, -106], ['そよぎ野', 36, -88]];
const DOTS = [['#a03be0', '妖'], ['#ffd84a', '強め'], ['#ff7a2a', '強い'], ['#d0106a', 'あぶない']];
// 名前の札
function plate(g, text, x, y, u, on, W) {
  g.font = `900 ${11.5 * u}px Mawari, sans-serif`; g.textAlign = 'center'; const w = g.measureText(text).width + 12 * u, h = 17 * u; x = Math.min(W - w / 2 - 3 * u, Math.max(w / 2 + 3 * u, x)); g.lineJoin = 'round';
  g.fillStyle = on ? '#fff8e4' : '#cfc8d8'; g.strokeStyle = INK; g.lineWidth = 2.2 * u; g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, 6 * u); g.fill(); g.stroke(); g.fillStyle = on ? INK : '#5d5470'; g.fillText(text, x, y + 4.2 * u);
}
// 上から見た屋根
function roof(g, q, X, Z, sc, u) {
  g.strokeStyle = INK; g.lineWidth = 2.2 * u; g.lineJoin = 'round'; const x = X(q.x), z = Z(q.z);
  if (q.r) { const r = q.r * 1.15 * sc; g.fillStyle = '#2a162640'; g.beginPath(); g.arc(x + 2 * u, z + 4 * u, r, 0, 7); g.fill(); g.fillStyle = q.c; g.beginPath(); g.arc(x, z, r, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#ffffff4a'; g.beginPath(); g.arc(x - r * 0.25, z - r * 0.28, r * 0.5, 0, 7); g.fill(); g.fillStyle = '#ffd84a'; g.beginPath(); g.arc(x, z, r * 0.17, 0, 7); g.fill(); g.lineWidth = 1.5 * u; g.stroke(); return; }
  const w = (q.w + 1) * sc, d = (q.d + 1) * sc; g.fillStyle = '#2a162640'; g.fillRect(x - w / 2 + 2 * u, z - d / 2 + 4 * u, w, d); g.fillStyle = q.c; g.beginPath(); g.roundRect(x - w / 2, z - d / 2, w, d, 3 * u); g.fill(); g.fillStyle = '#ffffff40'; g.fillRect(x - w / 2, z - d / 2, w, d / 2); g.beginPath(); g.roundRect(x - w / 2, z - d / 2, w, d, 3 * u); g.stroke();
  g.lineWidth = 3.4 * u; g.beginPath(); g.moveTo(x - w / 2, z); g.lineTo(x + w / 2, z); g.stroke(); g.lineWidth = 1.4 * u; g.strokeStyle = '#ffe9b0'; g.beginPath(); g.moveTo(x - w / 2 + 2 * u, z); g.lineTo(x + w / 2 - 2 * u, z); g.stroke();
}
// 主人公から行き先への点線。進む向きへ流れる
function route(g, a, b, u, t) { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d < 34 * u) return; g.lineCap = 'round'; for (const [w, c] of [[6.5, INK], [3.4, '#ffe25a']]) { g.strokeStyle = c; g.lineWidth = w * u; g.setLineDash([0.1, 10 * u]); g.lineDashOffset = -t * 14 * u % (10 * u); g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); } g.setLineDash([]); g.lineCap = 'butt'; }
let face = null;
function pin(g, x, y, u, t, src) {                                  // 今いる所: 主人公の顔のピン。小さくはねる
  if (!face && src) { face = new Image(); face.src = src; } for (const k of [(t * 0.6) % 1, (t * 0.6 + 0.5) % 1]) { g.globalAlpha = 0.8 * (1 - k); g.strokeStyle = '#fff'; g.lineWidth = 3 * u; g.beginPath(); g.ellipse(x, y, (6 + 20 * k) * u, (4 + 13 * k) * u, 0, 0, 7); g.stroke(); } g.globalAlpha = 1;
  const r = 16 * u, cy = y - 27 * u - Math.abs(Math.sin(t * 3)) * 4 * u; g.lineJoin = 'round'; g.strokeStyle = INK; g.fillStyle = '#ff9a1e'; g.lineWidth = 3 * u; g.beginPath(); g.moveTo(x, y); g.lineTo(x - r * 0.72, cy + r * 0.8); g.arc(x, cy, r * 1.08, 2.4, 0.74 + Math.PI * 2); g.closePath(); g.fill(); g.stroke();
  g.save(); g.beginPath(); g.arc(x, cy, r * 0.82, 0, 7); g.fillStyle = '#d6f0ff'; g.fill(); g.clip(); if (face?.complete && face.naturalWidth) g.drawImage(face, x - r * 0.95, cy - r * 0.95, r * 1.9, r * 1.9); g.restore(); g.lineWidth = 1.8 * u; g.beginPath(); g.arc(x, cy, r * 0.82, 0, 7); g.stroke();
}
function compass(g, x, y, r, u) { g.lineJoin = 'round'; g.fillStyle = '#fff8e4'; g.strokeStyle = INK; g.lineWidth = 2.4 * u; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke(); for (let i = 0; i < 4; i++) { g.save(); g.translate(x, y); g.rotate(i * Math.PI / 2); g.fillStyle = i ? '#8f86a8' : '#e8452e'; g.beginPath(); g.moveTo(0, -r * 0.86); g.lineTo(r * 0.24, 0); g.lineTo(-r * 0.24, 0); g.closePath(); g.fill(); g.restore(); } g.fillStyle = '#f2b638'; g.beginPath(); g.arc(x, y, r * 0.2, 0, 7); g.fill(); g.lineWidth = 1.5 * u; g.stroke(); g.font = `900 ${11 * u}px Mawari, sans-serif`; g.textAlign = 'center'; g.lineWidth = 3.4 * u; g.strokeText('北', x, y - r - 3 * u); g.fillStyle = '#fff'; g.fillText('北', x, y - r - 3 * u); }
function clock(g, m, u) {                                          // 左上に、時刻。太陽か月と、一日のどのあたりか
  const { part, at } = m, x = 17 * u, y = 17 * u, r = 11.5 * u, col = { day: ['#7fd0f7', '#ffd23a'], dusk: ['#f79a6c', '#ffe08a'], night: ['#23357c', '#fff0b0'], dawn: ['#f3b4c4', '#fff0c0'] }[part];
  g.lineWidth = 2.4 * u; g.strokeStyle = INK; g.fillStyle = col[0]; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke(); g.fillStyle = col[1]; g.beginPath(); g.arc(x, y, 5.4 * u, 0, 7); g.fill();
  if (part === 'night') { g.fillStyle = col[0]; g.beginPath(); g.arc(x + 2.8 * u, y - 1.8 * u, 4.8 * u, 0, 7); g.fill(); } else { g.strokeStyle = col[1]; g.lineWidth = 1.7 * u; for (let i = 0; i < 8; i++) { const a = i * 0.785; g.beginPath(); g.moveTo(x + Math.cos(a) * 7 * u, y + Math.sin(a) * 7 * u); g.lineTo(x + Math.cos(a) * 9 * u, y + Math.sin(a) * 9 * u); g.stroke(); } }
  g.strokeStyle = '#f2b638'; g.lineWidth = 2.6 * u; g.beginPath(); g.arc(x, y, r + 2.4 * u, -1.571, -1.571 + at * 6.283); g.stroke();
}
// 大きい地図の見出しと、しるしの説明
function legend(g, m, A, W, H, u) {
  const text = (t, x, y, size, col, al = 'left') => { g.font = `900 ${size * u}px Mawari, sans-serif`; g.textAlign = al; g.fillStyle = col; g.fillText(t, x, y); }, top = look.top * u;
  g.fillStyle = '#1d1b45'; g.fillRect(0, 0, W, 46 * u + top); g.fillStyle = '#f2b638'; g.fillRect(0, 46 * u + top, W, 3 * u); text(A.dun ? A.dun.d.name : A.sea ? A.sea.name : A.kuro ? 'くろがね島' : A.yoi ? '宵あかり島' : A.deep ? 'あわいの大空洞' : A.tower ? '六灯の塔' : A.isle ? '五彩の島' : 'めぐり島', 48 * u, 30 * u + top, 20, '#fff8e4'); text(`いま　${m.area || ''}`, W - 14 * u, 29 * u + top, 13, '#ffe25a', 'right');
  const y0 = H - (118 + look.bot) * u; g.fillStyle = '#1d1b45'; g.fillRect(0, y0, W, H - y0); g.fillStyle = '#f2b638'; g.fillRect(0, y0 - 3 * u, W, 3 * u);
  let x = 26 * u; const y = y0 + 21 * u; if (m.goals.some((o) => same(o, A))) { star(g, x, y, 8 * u, 0); text('もくてき', x + 13 * u, y + 5 * u, 12, '#fff'); x += 84 * u; }
  if (!A.tower) for (const [c, n] of DOTS) { g.fillStyle = c; g.strokeStyle = '#fff'; g.lineWidth = 1.6 * u; g.beginPath(); g.arc(x, y, 5 * u, 0, 7); g.fill(); g.stroke(); text(n, x + 10 * u, y + 5 * u, 12, '#fff'); x += (24 + n.length * 12) * u; }
  text(A.tower ? '' : look.k > 1 ? 'ゆびで うごかせる。名所にふれると、とべる' : '行ったことのある名所にふれると、とべる', 16 * u, y0 + 46 * u, 12, '#cfcaf0');
}
// 巨大ヌシの ねむる所。青い山のような背中と、尾
const PEAKS = SPAWNS.filter((d) => d.titan);
function peak(g, x, y, r) {
  const path = (q) => { g.beginPath(); q.forEach(([a, b], i) => (i ? g.lineTo(x + a * r, y + b * r) : g.moveTo(x + a * r, y + b * r))); g.closePath(); }; g.lineJoin = 'round'; g.lineWidth = r * 0.13; g.strokeStyle = INK;
  path([[0.52, 0.2], [0.62, -0.4], [0.24, -0.9], [0.56, -0.86], [0.76, -0.62], [1.0, -0.9], [1.3, -0.84], [0.92, -0.36], [0.9, 0.3]]); g.fillStyle = '#2f55a8'; g.fill(); g.stroke();
  path([[-1, 0.55], [-0.98, 0.1], [-0.74, -0.34], [-0.3, -0.58], [0.2, -0.5], [0.66, -0.2], [0.92, 0.2], [0.96, 0.55]]); g.fill(); g.stroke(); path([[-0.8, 0.02], [-0.6, -0.26], [-0.26, -0.42], [0.1, -0.38], [-0.3, -0.2], [-0.6, 0.04]]); g.fillStyle = '#86aef0'; g.fill();
}
export function drawMap(c, img, p, rot, yaw, marks, big, t = 0) {
  const b = c.getBoundingClientRect(), u = Math.min(devicePixelRatio || 1, 2), W = Math.round(b.width * u), H = Math.round(b.height * u); if (!W || !H) return;
  if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
  const F = frame(b, p, big, u), { A, sc } = F, G = A.G, K_ = A.k || K, g = c.getContext('2d'), X = (x) => F.cx + (x - F.ox) * sc, Z = (z) => F.cy + (z - F.oz) * sc, wide = big && look.k > 1;
  g.fillStyle = A.tower ? '#1d1838' : SEA; g.fillRect(0, 0, W, H); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; if (img.k) { const q = seaTile(), e = 40 * sc / 3; g.save(); g.fillStyle = g.createPattern(q, 'repeat'); g.translate(X(0) % (e * 8), Z(0) % (e * 8)); g.scale(e * 8 / 320 / 2, e * 8 / 320 / 2); g.fillRect(-1e4, -1e4, 2e4, 2e4); g.restore(); g.drawImage(img, X(img.x0), Z(img.z0), img.width / img.k * sc, img.height / img.k * sc); }
  else g.drawImage(img, X(G.x0), Z(G.z0), img.width / K_ * sc, img.height / K_ * sc);
  if (marks.season && !A.tower && !A.isle) {                          // 天気の荒れている間は、地図も 西と東で色がかわる
    const { heat, cold, spring } = marks.season, edge = X(-F.oz * SKEW), hw = 5 * sc, k = g.createLinearGradient(edge - hw, 0, edge + hw, 0); g.save();
    if (heat + cold > 0.02) { k.addColorStop(0, `rgba(255,${150},60,${heat * 0.62})`); k.addColorStop(0.42, `rgba(255,190,110,${heat * 0.55})`); k.addColorStop(0.5, '#6a4a9acc'); k.addColorStop(0.58, `rgba(226,238,255,${cold * 0.6})`); k.addColorStop(1, `rgba(214,232,255,${cold * 0.72})`); g.transform(1, 0, -SKEW, 1, SKEW * F.cy, 0); g.fillStyle = k; g.fillRect(-W, 0, W * 3, H); }
    else if (spring > 0.02) { g.fillStyle = `rgba(255,190,214,${spring * 0.3})`; g.fillRect(0, 0, W, H); } g.restore();
  }
  const dot = (x, z, col, r) => { g.fillStyle = col; g.strokeStyle = INK; g.lineWidth = 2.2 * u; g.beginPath(); g.arc(X(x), Z(z), r * u, 0, 7); g.fill(); g.stroke(); };
  if (big && !A.tower && !A.isle) { g.font = `900 ${(wide ? 17 : 11) * u}px Mawari, sans-serif`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 3.6 * u; for (const [n, x, z] of LANDNAMES) { g.strokeStyle = '#1f5a34b8'; g.strokeText(n, X(x), Z(z)); g.fillStyle = '#f2ffd8'; g.fillText(n, X(x), Z(z)); } }
  for (const [a, b] of marks.spans || []) for (const [w, col] of [[2.5, INK], [1.9, '#c98a4a']]) { g.lineCap = 'butt'; g.strokeStyle = col; g.lineWidth = w * sc; g.beginPath(); g.moveTo(X(a.x), Z(a.z)); g.lineTo(X(b.x), Z(b.z)); g.stroke(); }      // 塔の回り橋
  for (const o of marks.things || []) thing(g, o, X(o.x), Z(o.z), (big ? 11 : 9) * u);
  const close = (!big || wide) && !A.tower; if (close && !A.isle) for (const q of marks.blocks) if (q.c !== '#f2b638') roof(g, q, X, Z, sc, big ? u * 0.8 : u);
  if (!A.tower && !A.isle && !A.deep && !A.yoi) for (const o of PEAKS) peak(g, X(o.x), Z(o.z), (big && !wide ? 11 : 20) * u);
  for (const o of marks.glints || []) { g.fillStyle = '#fff27a'; g.strokeStyle = '#c47a12'; g.lineWidth = u; g.beginPath(); g.arc(X(o.x), Z(o.z), (big && !wide ? 1.6 : 3.4) * u, 0, 7); g.fill(); g.stroke(); }
  const edge = (x, z, m) => { const px = X(x), pz = Z(z), cx = Math.min(W - m, Math.max(m, px)), cz = Math.min(H - m, Math.max(m + (px > W - 36 * u && m < 36 * u ? 22 * u : 0), pz)); return [cx, cz, cx !== px || cz !== pz]; };
  // 名所。近い物が手前になるよう、北から順に
  const names = [], size = (big ? (wide ? 66 : 42) : 62) * u;
  for (const m of [...MARKS].sort((a, b) => a.z - b.z)) {
    if (!here(m, A)) continue; const near = Math.hypot(m.x - p.x, m.z - p.z), veil = marks.veiled?.(m.id), been = !big || m.id === 'town' || marks.seen?.includes(m.id);
    if (big) { const x = X(m.x), z = Z(m.z); if (veil) { names.push(['？？？', x, z + 19 * u, false]); if (!marks.doubts?.some((o) => o.big && Math.hypot(o.x - m.x, o.z - m.z) < 2)) doubt(g, x, z, 9 * u, '#8d8aa8', 0); continue; } if (!(m.id === 'town' && wide)) g.drawImage(landmark(m.id, been), x - size / 2, z - size * 0.72, size, size); names.push([m.name, x, z + size * 0.31 + (m.id === 'yashiro' ? 2 * u : 0), been]); continue; }
    const [x, z, off] = edge(m.x, m.z, 15 * u); if (veil || (m.id === 'town' && near < 26)) continue;
    if (!off) { if (m.id !== 'town') g.drawImage(landmark(m.id), x - size / 2, z - size * 0.72, size, size); } else if (['town', 'tower', 'yashiro'].includes(m.id)) mark(g, m.id, x, z, 11 * u);     // 見えない所にある里と塔は、ふちに出す
  }
  if (close) for (const n of marks.people) if (same(n, A)) { const k = marks.asks?.(n.id); dot(n.x, n.z, k === 'done' ? '#7be05a' : k === 'new' ? '#ffc93a' : '#fff', k && k !== 'wait' ? 5 : 3.6); }
  for (const f of marks.foes) if (same(f, A)) dot(f.x, f.z, (DOTS[f.k] || DOTS[0])[0], (big && !wide ? 2.5 : 4.8) * (f.k > 1 ? 1.4 : 1));
  for (const o of marks.haze || []) { g.font = `900 ${(big && !wide ? 12 : 19) * u}px Mawari, sans-serif`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 5 * u; g.strokeStyle = INK; g.strokeText('？', X(o.x), Z(o.z) + 6 * u); g.fillStyle = '#d9b8ff'; g.fillText('？', X(o.x), Z(o.z) + 6 * u); }
  const mx = X(p.x), mz = Z(p.z); for (const [n, x, z, on] of names) if (x > 0 && x < W) plate(g, n, x, Math.abs(x - mx) < 48 * u && z > mz - 40 * u && z < mz + 14 * u ? mz + 19 * u : z, u, on, W);      // ピンに かくれる名前は、下へずらす
  for (const o of marks.doubts || []) if (same(o, A)) {     // ？: なにかいる所。大将は大きく脈うつ
    const [x, z, off] = edge(o.x, o.z, (o.big ? 17 : 12) * u); if (big ? off : off && !o.big) continue; if (off && Math.hypot(o.x - p.x, o.z - p.z) > 95) continue;
    doubt(g, big && !o.big ? x + 15 * u : x, big && !o.big ? z - 14 * u : z, (o.big ? (off ? 10 : 13) : big ? 7.5 : 10) * u, o.c, o.big ? t : 0);
  }
  const me = [X(p.x), Z(p.z)], aims = marks.goals.filter((o) => same(o, A) && (big || !o.side || !edge(o.x, o.z, 14 * u)[2])).sort((a, b) => !!a.side - !!b.side || Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z));
  if (aims[0] && !aims[0].side) route(g, me, [X(aims[0].x), Z(aims[0].z)], u * (big ? 0.85 : 1), t);
  if (marks.mate && same(marks.mate, A)) {                            // ともだち: だいだいの丸。小さい地図では、見えない時は ふちに出す
    const [x, z, off] = edge(marks.mate.x, marks.mate.z, 14 * u); for (const [r, col] of [[12, INK], [9.6, '#fff'], [7.4, '#ff7a1e']]) { g.fillStyle = col; g.beginPath(); g.arc(x, z, r * u, 0, 7); g.fill(); } g.fillStyle = '#fff'; g.beginPath(); g.arc(x, z - 1.8 * u, 2.3 * u, 0, 7); g.arc(x, z + 3.6 * u, 3.6 * u, Math.PI, 0); g.fill(); if (off && !big) { g.font = `900 ${11 * u}px Mawari, sans-serif`; g.textAlign = 'center'; g.lineWidth = 4 * u; g.strokeStyle = INK; const q = `${Math.round(Math.hypot(marks.mate.x - p.x, marks.mate.z - p.z))}m`, y = z + (z > H / 2 ? -15 : 24) * u; g.strokeText(q, x, y); g.fillStyle = '#ffd9b0'; g.fillText(q, x, y); }
  }
  if (big) pin(g, ...me, u, t, marks.face);
  aims.forEach((o, i) => { const [x, z, off] = big ? [X(o.x), Z(o.z), false] : edge(o.x, o.z, 36 * u); if (!off) for (const k of [(t * 0.7) % 1]) { g.globalAlpha = 1 - k; g.strokeStyle = o.side ? '#19b8c9' : '#ff3b30'; g.lineWidth = 3 * u; g.beginPath(); g.arc(x, z, (9 + 15 * k) * u, 0, 7); g.stroke(); g.globalAlpha = 1; } star(g, x, z, (o.side ? 0.8 : 1) * (big ? 11 : off ? 10 : 12) * u, t, o.side);
    if (!big && i === 0 && off) { g.font = `900 ${12 * u}px Mawari, sans-serif`; g.textAlign = 'center'; g.lineWidth = 4 * u; g.strokeStyle = INK; const s = `${Math.round(Math.hypot(o.x - p.x, o.z - p.z))}m`, k = Math.hypot(me[0] - x, me[1] - z) < 62 * u, y = z + (k ? 5 : z > H / 2 ? -17 : 26) * u, q = k ? x + (x > W - 70 * u ? -32 : 32) * u : x; g.strokeText(s, q, y); g.fillStyle = '#fff'; g.fillText(s, q, y); } });
  if (!big) you(g, ...me, rot, yaw, u * 1.15);
  if (big) { legend(g, marks, A, W, H, u); compass(g, W - 28 * u, (HEAD + 40 + look.top) * u, 15 * u, u); }
  if (marks.clock) { g.save(); if (big) g.translate(6 * u, (6 + look.top) * u); clock(g, marks.clock, u); g.restore(); }
  if (!big) { g.font = `900 ${11 * u}px Mawari, sans-serif`; g.textAlign = 'center'; g.fillStyle = INK; g.beginPath(); g.arc(W - 14 * u, 14 * u, 10 * u, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillText('北', W - 14 * u, 18 * u); }
}
