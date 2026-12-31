// 地図の絵。島の形・地形の段・森・道をまとめて1枚に描き、名所は1つずつの絵にする。すべてここで描くオリジナル
import { rng } from './land.js';
export const INK = '#2a1626', SEA = '#2f86d2';
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], rgb = (c, a = 1) => `rgba(${c.map(Math.round)},${a})`;
const sheet = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); return c; };

// ---- 筆。ふちどりのある形を描く小さな道具
function pen(g, lw = 3) {
  g.lineJoin = g.lineCap = 'round';
  const done = (fill, w = lw) => { if (fill) { g.fillStyle = fill; g.fill(); } if (w) { g.lineWidth = w; g.strokeStyle = INK; g.stroke(); } };
  return {
    poly(p, fill, w) { g.beginPath(); p.forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); done(fill, w); }, line(p, col, w) { g.beginPath(); p.forEach(([x, y]) => g.lineTo(x, y)); g.strokeStyle = col; g.lineWidth = w; g.stroke(); },
    disc(x, y, r, fill, w, ry = r) { g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, TAU); done(fill, w); }, box(x, y, w0, h, fill, w, r = 2) { g.beginPath(); g.roundRect(x, y, w0, h, r); done(fill, w); },
    path(d, fill, w) { const p = new Path2D(d); if (fill) { g.fillStyle = fill; g.fill(p); } if (w !== 0) { g.lineWidth = w ?? lw; g.strokeStyle = INK; g.stroke(p); } },
    shadow(x, y, r, ry = r * 0.34) { g.fillStyle = '#2a162638'; g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, TAU); g.fill(); },
    cloud(list, dark, light) { for (const [x, y, r] of list) { g.beginPath(); g.arc(x, y, r + 1.4, 0, TAU); g.fillStyle = INK; g.fill(); } for (const [x, y, r] of list) { g.beginPath(); g.arc(x, y, r - 0.6, 0, TAU); g.fillStyle = dark; g.fill(); } for (const [x, y, r] of list) { g.beginPath(); g.arc(x - r * 0.18, y - r * 0.26, r * 0.66, 0, TAU); g.fillStyle = light; g.fill(); } },
  };
}
// 家: 正面のかべと、三角の屋根
function house(p, x, y, s, roof, dark) {
  p.poly([[x - 8 * s, y], [x - 8 * s, y - 9 * s], [x, y - 16 * s], [x + 8 * s, y - 9 * s], [x + 8 * s, y]], '#fff0cf', 2.2 * s); p.box(x - 2.4 * s, y - 7 * s, 4.8 * s, 7 * s, '#a5663a', 1.6 * s, 1); p.poly([[x + 8 * s, y], [x + 8 * s, y - 9 * s], [x + 4.4 * s, y - 12 * s], [x + 4.4 * s, y]], '#e2c795', 0);
  p.poly([[x - 11 * s, y - 7 * s], [x, y - 19 * s], [x + 11 * s, y - 7 * s], [x + 8 * s, y - 5.4 * s], [x, y - 13.6 * s], [x - 8 * s, y - 5.4 * s]], roof, 2.2 * s); p.line([[x + 1.5 * s, y - 15.4 * s], [x + 8.6 * s, y - 7.8 * s]], dark, 1.8 * s);
}
const arch = (p, c, d) => { p.poly([[14, 78], [14, 34], [28, 34], [28, 78]], c); p.poly([[68, 78], [68, 34], [82, 34], [82, 78]], c); p.path('M12 38V30C14 8 82 8 84 30V38H68C66 24 30 24 28 38Z', c); p.poly([[22, 78], [22, 40], [28, 40], [28, 78]], d, 0); p.poly([[76, 78], [76, 38], [82, 38], [82, 78]], d, 0); for (const y of [48, 62]) { p.line([[15, y], [27, y]], INK + '99', 1.8); p.line([[69, y + 4], [81, y + 4]], INK + '99', 1.8); } };
// ---- 名所の絵。96×96 の中に、足もとを (48,84) にして描く
const ART = {
  town(p) { p.shadow(48, 80, 42, 11); house(p, 25, 58, 1.35, '#7d5ac0', '#5c3c9a'); house(p, 71, 60, 1.35, '#35a29a', '#20736e'); p.line([[42, 78], [48, 50], [54, 78]], INK, 7); p.line([[42, 78], [48, 50], [54, 78]], '#b9b2cc', 3.6); p.disc(48, 44, 16, null, 8.5); p.disc(48, 44, 16, null, 0); for (const [c, w] of [[INK, 8.5], ['#f7b92e', 4.4]]) { p.line([...Array(33)].map((_, i) => [48 + 16 * Math.cos(i * TAU / 32), 44 + 16 * Math.sin(i * TAU / 32)]), c, w); for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3 + 0.5; p.line([[48 - 14 * Math.cos(a), 44 - 14 * Math.sin(a)], [48 + 14 * Math.cos(a), 44 + 14 * Math.sin(a)]], c, w * 0.62); } } p.disc(48, 44, 4, '#fff3cf', 2.2); for (const a of [0.5, 2.6, 4.7]) p.disc(48 + 16 * Math.cos(a), 44 + 16 * Math.sin(a), 3.6, '#ff5a42', 2.2); house(p, 20, 84, 1.25, '#e2573f', '#a9331f'); house(p, 77, 85, 1.25, '#4b7fc4', '#2f5890'); },
  tower(p) { p.shadow(48, 84, 27); p.poly([[29, 84], [35, 34], [61, 34], [67, 84]], '#cfc8de'); p.poly([[56, 34], [61, 34], [67, 84], [57, 84]], '#a49bbb', 0); for (const [x, y] of [[38, 46], [50, 52], [36, 62], [47, 70]]) p.line([[x, y], [x + 8, y]], '#8d84a8', 2.4); p.box(29, 26, 38, 10, '#e7e1f0', 3, 3); p.poly([[26, 27], [48, 3], [70, 27]], '#2a9d8a'); p.poly([[50, 6], [69, 26], [57, 26]], '#1b7466', 0); p.line([[48, 3], [48, -1]], '#f2b638', 3); for (const x of [36, 48, 60]) p.disc(x, 31, 3, '#ffd84a', 1.8); p.path('M42 84V73a6 6 0 0 1 12 0V84Z', '#7a4a2a', 2.6); },
  tree(p) { p.shadow(48, 84, 28); p.path('M36 85C42 74 41 62 39 50H57C55 62 55 74 61 85C54 82 42 82 36 85Z', '#8f5a34'); p.path('M50 52C50 64 51 76 60 84C55 72 55 62 57 52Z', '#6b3f22', 0); p.line([[40, 63], [48, 65.500], [56, 63]], '#fff', 5); p.line([[40, 63], [48, 65.500], [56, 63]], '#ea5a45', 2.6); p.cloud([[25, 44, 15], [71, 44, 15], [35, 27, 17], [62, 27, 17], [48, 16, 15], [48, 42, 17]], '#2a8f4a', '#62c75a'); for (const [x, y] of [[30, 30], [58, 20], [68, 44], [42, 40], [22, 46]]) p.disc(x, y, 2.4, '#ffd84a', 1.4); },
  ring(p) { p.shadow(48, 84, 40, 9); p.path('M6 84C14 58 28 46 48 46S82 58 90 84Z', '#8fce58'); p.path('M52 46C74 48 83 62 90 84H60C66 70 64 56 52 46Z', '#69a940', 0); p.line([[18, 76], [30, 64], [42, 70]], '#5c9a38', 2.4); for (const [c, w] of [[INK, 13], ['#c9c3d6', 7.4]]) p.line([...Array(26)].map((_, i) => { const a = 0.95 * Math.PI + i * 1.1 * Math.PI / 25 - 0.05; return [48 + 15 * Math.cos(a), 34 + 17 * Math.sin(a)]; }).concat([[62, 50]]), c, w); p.line([[33, 32], [33, 50]], INK, 13); p.line([[33, 31], [33, 49]], '#dcd7e6', 7.4); p.line([[63, 34], [63, 50]], '#a29bb4', 3); },
  light(p) { p.shadow(48, 84, 22); p.poly([[2, 14], [38, 24], [38, 30], [2, 38]], '#fff3a8aa', 0); p.poly([[94, 14], [58, 24], [58, 30], [94, 38]], '#fff3a8aa', 0); p.poly([[34, 84], [39, 36], [57, 36], [62, 84]], '#fffaf0'); for (const [a, b] of [[46, 56], [66, 76]]) { const q = (y) => 5 * (y - 36) / 48; p.poly([[39 - q(a), a], [57 + q(a), a], [57 + q(b), b], [39 - q(b), b]], '#1f8f98', 0); } p.poly([[54, 36], [57, 36], [62, 84], [56, 84]], '#2a162626', 0); p.poly([[34, 84], [39, 36], [57, 36], [62, 84]], null); p.box(35, 32, 26, 6, '#1f6f78', 2.6); p.box(40, 19, 16, 13, '#ffe25a', 2.6); p.path('M36 20C38 8 58 8 60 20Z', '#e2573f'); },
  lake(p) { p.disc(48, 66, 40, '#3f9fe4', 3, 19); p.disc(44, 63, 30, '#7cc8f4', 0, 12); p.line([[20, 66], [28, 64], [36, 66]], '#e8f8ff', 2.6); p.line([[56, 74], [64, 72], [72, 74]], '#e8f8ff', 2.6); p.line([[48, 62], [48, 34]], INK, 8); p.line([[48, 62], [48, 34]], '#a89fbc', 4); p.box(37, 24, 22, 19, '#ffe25a', 3, 5); p.poly([[31, 26], [48, 11], [65, 26]], '#8a7dc0'); p.disc(48, 34, 4.4, '#fff', 0); p.disc(68, 60, 8, '#4cb45c', 2.2, 4); p.disc(69, 57, 3.6, '#ff9ac0', 1.8); p.disc(26, 73, 7, '#4cb45c', 2.2, 3.6); },
  rocks(p) { p.shadow(48, 84, 38, 9); p.poly([[10, 84], [16, 46], [26, 36], [36, 52], [38, 84]], '#a7a0ba'); p.poly([[26, 38], [35, 52], [37, 84], [27, 84]], '#837b9c', 0); p.poly([[58, 84], [62, 42], [72, 30], [84, 50], [88, 84]], '#a7a0ba'); p.poly([[73, 33], [83, 50], [87, 84], [74, 84]], '#837b9c', 0); p.poly([[29, 84], [36, 22], [48, 5], [60, 24], [67, 84]], '#c9c3d6'); p.poly([[49, 8], [59, 25], [65, 84], [50, 84]], '#978fae', 0); p.line([[41, 40], [46, 52], [42, 62]], '#837b9c', 2.4); p.disc(24, 82, 6, '#5fb84c', 2.2, 4); p.disc(72, 82, 7, '#5fb84c', 2.2, 4); },
  mill(p) { p.shadow(48, 84, 24); p.poly([[32, 84], [37, 40], [59, 40], [64, 84]], '#fff0d2'); p.poly([[54, 40], [59, 40], [64, 84], [56, 84]], '#dcc294', 0); p.path('M33 42C36 22 60 22 63 42Z', '#e2573f'); p.path('M42 84V73a6 6 0 0 1 12 0V84Z', '#8a5630', 2.6); p.box(43, 54, 9, 9, '#8fd4f4', 2.4); for (let i = 0; i < 4; i++) { const a = 0.42 + i * Math.PI / 2, c = Math.cos(a), s = Math.sin(a), q = (u, v) => [48 + c * u - s * v, 38 + s * u + c * v]; p.line([q(0, 0), q(34, 0)], INK, 4.6); p.poly([q(9, 0), q(33, 0), q(33, 10), q(9, 7)], '#fffaf0', 2.4); p.line([q(17, 1), q(17, 7)], '#c98a4a', 1.8); p.line([q(25, 1), q(25, 8)], '#c98a4a', 1.8); } p.disc(48, 38, 4.4, '#f2b638', 2.4); },
  flower(p) { p.shadow(48, 82, 38, 9); p.path('M8 82C14 58 30 48 48 48S82 58 88 82Z', '#86cf58'); p.path('M54 49C74 52 83 64 88 82H64C68 70 64 58 54 49Z', '#62a842', 0); for (const [x, y, c, s] of [[30, 66, '#ff8ab4', 1], [62, 72, '#fff', 0.9], [47, 56, '#ffd84a', 0.9], [74, 68, '#ff8ab4', 0.75], [20, 76, '#c99aff', 0.8], [46, 76, '#ff7a6a', 1]]) { for (let i = 0; i < 5; i++) { const a = i * TAU / 5 - 1.57; p.disc(x + 5.4 * s * Math.cos(a), y + 5.4 * s * Math.sin(a), 4 * s, c, 1.6); } p.disc(x, y, 3.2 * s, '#f2a02a', 1.4); } p.line([[48, 48], [48, 26]], '#3f8a3a', 4); for (let i = 0; i < 6; i++) { const a = i * TAU / 6; p.disc(48 + 10 * Math.cos(a), 20 + 10 * Math.sin(a), 7.4, '#ff8ab4', 2.4); } p.disc(48, 20, 6.4, '#ffd84a', 2.4); },
  port(p) { p.disc(48, 80, 42, '#6cc4f2aa', 0, 11); for (const x of [10, 26, 42]) p.box(x, 66, 5, 16, '#7a4a2a', 2.2, 1); p.box(4, 60, 48, 9, '#c98a4a', 2.8); for (const x of [16, 28, 40]) p.line([[x, 61], [x, 68]], '#8a5630', 1.8); p.line([[66, 74], [66, 14]], INK, 6); p.line([[66, 74], [66, 14]], '#a5663a', 2.8); p.path('M69 18C84 30 90 46 90 60H69Z', '#fffaf0'); p.path('M69 40H86C89 47 90 53 90 60H69Z', '#ff6a50', 0); p.path('M69 18C84 30 90 46 90 60H69Z', null); p.path('M62 28C54 38 50 48 49 60H62Z', '#ffe9b8'); p.path('M42 66H94C92 78 86 86 78 86H58C49 86 44 78 42 66Z', '#b8642e'); p.line([[47, 72], [89, 72]], '#f2b638', 2.8); },
  kumoi(p) { p.shadow(48, 82, 42, 9); arch(p, '#e6dfc8', '#b9ae90'); p.disc(48, 52, 9, '#ffd45a', 2.6); p.cloud([[14, 80, 9], [28, 84, 10], [68, 84, 10], [82, 80, 9], [48, 86, 8]], '#d5e6f8', '#fff'); },
  yashiro(p) { p.shadow(48, 82, 42, 9); arch(p, '#d8c8a8', '#a8926c'); for (let i = 0; i < 8; i++) { const a = i * TAU / 8; p.line([[48 + 14 * Math.cos(a), 54 + 14 * Math.sin(a)], [48 + 19 * Math.cos(a), 54 + 19 * Math.sin(a)]], INK, 6); p.line([[48 + 14 * Math.cos(a), 54 + 14 * Math.sin(a)], [48 + 19 * Math.cos(a), 54 + 19 * Math.sin(a)]], '#ffb02a', 3); } p.disc(48, 54, 11, '#ff7a2a', 2.8); p.disc(46, 52, 6, '#ffd45a', 0); },
  haguruma(p) { p.shadow(48, 82, 42, 9); arch(p, '#8d92b4', '#5d628a'); const t = []; for (let i = 0; i < 40; i++) { const a = i * TAU / 40, r = i % 5 < 2 ? 18 : 13; t.push([48 + r * Math.cos(a), 56 + r * Math.sin(a)]); } p.poly(t, '#c2384a', 2.8); p.disc(48, 56, 6, '#ffd0c8', 2.4); },
  aka(p) { p.shadow(48, 84, 40, 9); p.poly([[6, 84], [34, 36], [42, 40], [50, 36], [58, 40], [90, 84]], '#b8553a'); p.poly([[58, 40], [90, 84], [58, 84], [50, 50]], '#8c3a28', 0); p.path('M34 37C38 52 42 44 44 58C48 48 50 60 53 46C55 50 57 44 58 40C50 34 42 34 34 37Z', '#ffb02a', 2.2); p.path('M47 34C36 24 44 18 45 6C54 14 62 20 55 34Z', '#ff6a2a'); p.path('M48 33C44 26 49 22 50 17C54 23 56 28 53 33Z', '#ffe25a', 0); },
  ki(p) { p.shadow(48, 84, 40, 9); p.path('M6 84C16 56 30 50 48 50S80 56 90 84Z', '#f0c944'); p.path('M54 50C74 54 84 64 90 84H66C70 70 66 58 54 50Z', '#c99a22', 0); p.cloud([[30, 24, 12], [48, 17, 14], [66, 24, 12], [48, 27, 11]], '#8d88b4', '#c9c5e4'); p.poly([[52, 32], [36, 56], [47, 56], [41, 78], [63, 48], [51, 48], [59, 32]], '#ffe23a'); },
  shiro(p) { p.shadow(48, 84, 42, 9); p.poly([[4, 84], [28, 38], [44, 62], [58, 84]], '#a9c0e0'); p.poly([[24, 84], [54, 12], [92, 84]], '#bcd0ec'); p.poly([[54, 14], [90, 84], [62, 84], [56, 46]], '#8aa6d0', 0); p.poly([[54, 12], [40, 45], [48, 40], [54, 48], [61, 39], [70, 44]], '#fff', 2.4); p.poly([[28, 38], [20, 54], [27, 51], [32, 57], [37, 52]], '#fff', 2.2); for (const [x, y] of [[16, 24], [80, 22], [30, 14]]) p.disc(x, y, 2.6, '#fff', 1.4); },
  kuro(p) { p.shadow(48, 84, 40, 9); p.path('M66 6A20 20 0 1 0 84 34A17 17 0 0 1 66 6Z', '#ffe9a0'); for (const [x, y, s] of [[24, 84, 1], [72, 84, 0.95], [48, 84, 1.25]]) { p.box(x - 3.4 * s, y - 12 * s, 6.8 * s, 12 * s, '#4a3048', 2.2); p.poly([[x - 17 * s, y - 9 * s], [x, y - 34 * s], [x + 17 * s, y - 9 * s]], '#5d45a4'); p.poly([[x - 13 * s, y - 24 * s], [x, y - 48 * s], [x + 13 * s, y - 24 * s]], '#7a5cc8'); p.poly([[x + 2 * s, y - 43 * s], [x + 12 * s, y - 25 * s], [x + 2 * s, y - 25 * s]], '#5d45a4', 0); } p.disc(44, 58, 2.6, '#ffe23a', 0); p.disc(52, 58, 2.6, '#ffe23a', 0); },
  ao(p) { p.disc(48, 66, 42, '#2f9fc4', 3, 20); p.disc(44, 63, 32, '#74dcd8', 0, 13); p.line([[14, 66], [22, 64], [30, 66]], '#f0ffff', 2.4); for (const [x, y] of [[24, 74], [72, 58], [70, 78]]) p.disc(x, y, 9, '#3fae6a', 2.4, 4.4); p.path('M48 68C30 62 30 46 34 42C40 46 44 50 48 58C52 50 56 46 62 42C66 46 66 62 48 68Z', '#ff9ac8'); p.path('M48 68C40 58 42 44 48 36C54 44 56 58 48 68Z', '#ffd0e4'); p.path('M60 22C52 32 66 36 60 22Z', '#5ac8ff'); },
};
ART.port2 = ART.port;
const kept = {};
// 名所の絵。mode: 行った／まだ（うすい影） 
export function landmark(id, been = true) {
  return kept[id + been] ??= sheet(240, 240, (g) => { g.scale(2.5, 2.5); (ART[id] || ART.ring)(pen(g, 3)); if (!been) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#c4bccdd0'; g.fillRect(0, 0, 240, 240); } });
}

// ---- 木。1本ずつの小さな絵にして、北から順にならべる
const TREES = {
  round: (p) => { p.shadow(20, 42, 14, 5); p.box(16.500, 30, 7, 12, '#8a5630', 2, 2); p.cloud([[12, 24, 9], [28, 24, 9], [20, 14, 11], [20, 26, 9]], '#2f9a4c', '#6fd062'); },
  deep: (p) => { p.shadow(20, 42, 14, 5); p.box(16.500, 32, 7, 10, '#6f4426', 2, 2); p.cloud([[12, 26, 9], [28, 26, 9], [20, 13, 11], [20, 27, 9]], '#1d7440', '#3fa853'); },
  pine: (p) => { p.shadow(20, 42, 13, 5); p.box(17, 34, 6, 8, '#6f4426', 2, 1); p.poly([[5, 36], [20, 15], [35, 36]], '#1d7a48', 2); p.poly([[9, 24], [20, 3], [31, 24]], '#38a45c', 2); p.poly([[21, 7], [29, 23], [21, 23]], '#1d7a48', 0); },
  fire: (p) => { p.shadow(20, 42, 14, 5); p.box(16.500, 30, 7, 12, '#7a4028', 2, 2); p.cloud([[12, 24, 9], [28, 24, 9], [20, 14, 11], [20, 26, 9]], '#e2572a', '#ffa23a'); },
  gold: (p) => { p.shadow(20, 42, 14, 5); p.box(16.500, 30, 7, 12, '#8a5630', 2, 2); p.cloud([[12, 24, 9], [28, 24, 9], [20, 14, 11], [20, 26, 9]], '#dca21c', '#ffe05a'); },
  snow: (p) => { p.shadow(20, 42, 13, 5); p.box(17, 34, 6, 8, '#6a5a72', 2, 1); p.poly([[5, 36], [20, 15], [35, 36]], '#a9c4e6', 2); p.poly([[9, 24], [20, 3], [31, 24]], '#fff', 2); p.poly([[21, 7], [29, 23], [21, 23]], '#cfe0f4', 0); },
  dusk: (p) => { p.shadow(20, 42, 13, 5); p.box(17, 34, 6, 8, '#42304a', 2, 1); p.poly([[5, 36], [20, 15], [35, 36]], '#4c378e', 2); p.poly([[9, 24], [20, 3], [31, 24]], '#7a5cc8', 2); p.poly([[21, 7], [29, 23], [21, 23]], '#4c378e', 0); },
  teal: (p) => { p.shadow(20, 42, 14, 5); p.box(16.500, 30, 7, 12, '#6f5540', 2, 2); p.cloud([[12, 24, 9], [28, 24, 9], [20, 14, 11], [20, 26, 9]], '#1f98a4', '#6adcd0'); },
};
const trees = {}; const treeArt = (k) => (trees[k] ??= sheet(160, 176, (g) => { g.scale(4, 4); TREES[k](pen(g, 2)); }));

// ---- 島の絵。o: { G, coast, ground, water, stream, wet, tint(x,z)->色, wood(x,z)->木の種類かnull, curves, keep:[{x,z,r}], extra(g,X,Z,k) }
export function paintIsland(o) {
  const { coast, ground, water } = o, P = 20, G = { x0: o.G.x0 - P, z0: o.G.z0 - P, w: o.G.w + P * 2, h: o.G.h + P * 2 }, k = 7, S = 0.5, w = Math.round(G.w / S), h = Math.round(G.h / S), X = (x) => (x - G.x0) * k, Z = (z) => (z - G.z0) * k;
  // 高さと岸の近さを、先に全部しらべる
  const H = new Float32Array(w * h), E = new Float32Array(w * h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = G.x0 + (i + 0.5) * S, z = G.z0 + (j + 0.5) * S; H[j * w + i] = ground(x, z); E[j * w + i] = coast(x, z); }
  const at = (i, j) => H[clamp(j, 0, h - 1) * w + clamp(i, 0, w - 1)], STEP = 2.3, lv = (v) => Math.floor(Math.max(0, v - 0.7) / STEP);
  const base = sheet(w, h, (g) => {
    const im = g.createImageData(w, h), d = im.data;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const q = j * w + i, x = G.x0 + (i + 0.5) * S, z = G.z0 + (j + 0.5) * S, e = E[q], y = H[q], dry = !(y < water) && !(o.stream && o.stream(x, z) < 2.3 && e > 0); let c;
      if (!dry && e < 9 && y < water) {                          // 海: 岸に近いほど明るい。帯で深さを見せる
        const s = -e + 1.1 * Math.sin(x * 0.35) * Math.cos(z * 0.31); const B = (v) => sm(v - 0.6, v + 0.6, s); c = mix(mix(mix([150, 224, 240], [104, 198, 236], B(2.6)), [72, 166, 226], B(7)), [47, 134, 210], B(13)); c = mix(c, [226, 249, 250], sm(water - 0.42, water - 0.2, y)); c[3] = 255 * (1 - sm(13.6, 14.6, s));
      } else if (!dry) c = mix([112, 196, 242], [66, 156, 226], sm(0.35, 0.95, water - y));
      else {
        const beach = sm(12.5, 9.5, e + 1.2 * Math.sin(x * 0.4 + z * 0.23)) * sm(0.5, 0.2, y), n = Math.sin(x * 0.21 + 1.7 * Math.sin(z * 0.13)) * Math.cos(z * 0.19 + 1.3 * Math.sin(x * 0.11));
        const f = lv(y); c = o.tint(x, z); c = mix(c, [255, 255, 200], n > 0.35 ? 0.13 : 0); c = mix(c, [120, 176, 70], n < -0.45 ? 0.16 : 0);
        if (f) c = mix(c, o.high?.(x, z) || [226, 192, 112], Math.min(0.72, 0.2 * f));
        c = mix(c, [252, 232, 172], beach); if (beach > 0.6 && ((i * 7 + j * 13) % 41 === 0)) c = [230, 202, 134];
        const g1 = clamp((at(i - 2, j) - at(i + 2, j) + at(i, j - 2) - at(i, j + 2)) * 0.13, -0.24, 0.2); c = g1 > 0 ? mix(c, [58, 64, 92], g1) : mix(c, [255, 255, 236], -g1);      // 北西から光。南東の斜面はかげる
      }
      const p = q * 4; d[p] = c[0]; d[p + 1] = c[1]; d[p + 2] = c[2]; d[p + 3] = c[3] ?? 255;
    }
    g.putImageData(im, 0, 0);
  });
  const out = sheet(G.w * k, G.h * k, (g) => {
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(base, 0, 0, g.canvas.width, g.canvas.height); g.lineCap = g.lineJoin = 'round';
    const r = rng(31), open = (x, z, m = 0) => !(o.keep || []).some((q) => Math.hypot(q.x - x, q.z - z) < q.r + m);
    // 高さの段と、川・湖の岸。地形から線を引いて、拡大してもなめらかに
    const lines = (f, level, ok = () => true) => { const q = new Path2D(), M = 2, V = (i, j) => f[j * w + i] - level; for (let j = 0; j + M < h; j += M) for (let i = 0; i + M < w; i += M) { const a = V(i, j), b = V(i + M, j), c = V(i + M, j + M), e = V(i, j + M), n = (a > 0) + (b > 0) + (c > 0) + (e > 0); if (n === 0 || n === 4 || !ok(i, j)) continue; const pt = []; if (a > 0 !== b > 0) pt.push([i + M * a / (a - b), j]); if (b > 0 !== c > 0) pt.push([i + M, j + M * b / (b - c)]); if (e > 0 !== c > 0) pt.push([i + M * e / (e - c), j + M]); if (a > 0 !== e > 0) pt.push([i, j + M * a / (a - e)]); for (let z = 0; z + 1 < pt.length; z += 2) { q.moveTo((pt[z][0] + 0.5) * S * k, (pt[z][1] + 0.5) * S * k); q.lineTo((pt[z + 1][0] + 0.5) * S * k, (pt[z + 1][1] + 0.5) * S * k); } } return q; };
    const inland = (i, j) => E[j * w + i] > 11, draw = (q, col, wd, dy = 0) => { g.save(); g.translate(0, dy * k); g.strokeStyle = col; g.lineWidth = wd * k; g.stroke(q); g.restore(); };
    for (let n = 1; n < 8; n++) { const q = lines(H, 0.7 + n * STEP, inland); draw(q, 'rgba(112,78,46,.5)', 0.75, 0.35); draw(q, 'rgba(255,250,214,.7)', 0.42, -0.2); }
    { const q = lines(H, water, (i, j) => { const e = E[j * w + i]; return e <= 12 && e > -12 && (!o.stream || e < 2 || o.stream(G.x0 + i * S, G.z0 + j * S) > 3); }); draw(q, '#e2f9fa', 1.5); draw(q, '#fff', 0.5); }      // 波うちぎわ
    if (o.stream) { const F = new Float32Array(w * h).fill(9); for (let q = 0; q < F.length; q++) { const x = G.x0 + (q % w + 0.5) * S, z = G.z0 + (Math.floor(q / w) + 0.5) * S; if (E[q] > 0) F[q] = o.stream(x, z); } const q = lines(F, 2.35, (i, j) => E[j * w + i] > 3 && H[j * w + i] > water - 0.6); draw(q, '#3f8f58', 0.9); draw(q, '#e2f6ff', 0.4); }
    { const q = lines(H, water, (i, j) => E[j * w + i] > 12 && (!o.stream || o.stream(G.x0 + i * S, G.z0 + j * S) > 4)); draw(q, '#3f8f58', 1.1); draw(q, '#e2f6ff', 0.45); }
    for (let i = 0; i < 1400; i++) { const x = G.x0 + r() * G.w, z = G.z0 + r() * G.h; if (coast(x, z) < 4 || !(ground(x, z) < water - 0.25)) continue; const s = 0.8 * k; g.strokeStyle = '#d8f2ffb0'; g.lineWidth = 0.35 * k; g.beginPath(); g.moveTo(X(x) - s, Z(z)); g.quadraticCurveTo(X(x), Z(z) - s * 0.8, X(x) + s, Z(z)); g.stroke(); }
    // 道: こい縁 → 土 → 明るいまん中 → わだちの点
    for (const [w0, col, dash] of [[4.3, '#7d5530'], [3.1, '#e9c98c'], [1.7, '#fbe9bf'], [0.45, '#c99c60', [1.2 * k, 2.2 * k]]]) { g.strokeStyle = col; g.lineWidth = w0 * k; g.setLineDash(dash || []); for (const q of o.curves) { g.beginPath(); q.forEach((p) => g.lineTo(X(p.x), Z(p.z))); g.stroke(); } } g.setLineDash([]);
    const onRoad = (x, z) => o.curves.some((q) => q.some((p) => Math.abs(p.x - x) < 3 && Math.abs(p.z - z) < 3));
    // 草むらと小さな花、小石
    for (let i = 0; i < 1500; i++) { const x = G.x0 + r() * G.w, z = G.z0 + r() * G.h, v = r(); if (coast(x, z) < 14 || ground(x, z) < water + 0.4 || (o.stream && o.stream(x, z) < 4) || !open(x, z) || onRoad(x, z)) continue; const a = X(x), b = Z(z); if (v < 0.72) { g.strokeStyle = o.blade?.(x, z) || '#4c9c40'; g.lineWidth = 0.3 * k; for (const q of [-0.55, 0, 0.55]) { g.beginPath(); g.moveTo(a + q * 0.6 * k, b); g.lineTo(a + q * 1.4 * k, b - (q ? 0.8 : 1.15) * k); g.stroke(); } } else { g.fillStyle = ['#fff', '#ffd84a', '#ff9ab4', '#d6b4ff'][i % 4]; for (let q = 0; q < 4; q++) { g.beginPath(); g.arc(a + Math.cos(q * 1.57) * 0.42 * k, b + Math.sin(q * 1.57) * 0.42 * k, 0.36 * k, 0, TAU); g.fill(); } g.fillStyle = '#f2a02a'; g.beginPath(); g.arc(a, b, 0.28 * k, 0, TAU); g.fill(); } }
    o.extra?.(g, X, Z, k, r);
    // 木
    const list = []; for (let z = G.z0; z < G.z0 + G.h; z += 4.1) for (let x = G.x0 + (Math.round(z / 4.1) % 2) * 2.3; x < G.x0 + G.w; x += 4.6) { const a = x + (r() - 0.5) * 2, b = z + (r() - 0.5) * 1.6, t = r(); if (coast(a, b) < 11 || ground(a, b) < water + 0.3 || (o.stream && o.stream(a, b) < 4.5) || !open(a, b, 2) || onRoad(a, b)) continue; const kind = o.wood(a, b, t); if (kind) list.push([a, b, kind, 0.88 + 0.3 * r()]); }
    for (const [x, z, kind, s] of list.sort((a, b) => a[1] - b[1])) { const W = 6.6 * s * k; g.drawImage(treeArt(kind), X(x) - W / 2, Z(z) - W * 1.02, W, W * 1.1); }
  });
  out.x0 = G.x0; out.z0 = G.z0; out.k = k; return out;                // 絵の左上の場所と、1mあたりの細かさ
}
// まわりの海。波のもようを、つなぎ目なくしきつめる
let tile = null;
export const seaTile = () => (tile ??= sheet(320, 320, (g) => { g.fillStyle = SEA; g.fillRect(0, 0, 320, 320); const r = rng(5); g.lineCap = 'round'; for (let i = 0; i < 9; i++) { const x = 30 + (i % 3) * 104 + r() * 40, y = 30 + Math.floor(i / 3) * 104 + r() * 50, s = 9 + r() * 5; g.strokeStyle = `rgba(200,234,255,${0.3 + r() * 0.3})`; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 2 * s, y); g.quadraticCurveTo(x - s, y - s, x, y); g.quadraticCurveTo(x + s, y - s, x + 2 * s, y); g.stroke(); } }));
