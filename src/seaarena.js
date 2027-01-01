// 章ごとの島の、戦いの舞台。絵はすべてその場で描くオリジナル（使い方は arena.js と同じ）
const W = 26, PX = 2048 / W;
export const PAINT = {
  // かざおり島。段々の緑の丘に、風車の列と 空いっぱいの たこ
  gale(b, r, g) {
    b.sky(['#2b84dc', '#7cc8f6', '#e6f8f4']); b.glow(5, 4.6, 5, '#fffbe0cc');
    for (const [x, y, k] of [[-4.6, 3.9, 1.5], [2.2, 4.3, 0.9], [8.4, 3.6, 1.5], [-10.4, 3.3, 1.2]]) b.cloud(x, y, k, '#ffffff', '#c6e2f6', r);
    g.strokeStyle = '#ffffffb0'; g.lineCap = 'round'; for (let i = 0; i < 9; i++) { const x = -12 + r() * 22, y = 2.9 + r() * 2.4, w = 1.6 + r() * 1.6; g.lineWidth = 4; g.beginPath(); g.moveTo(b.X(x), b.Y(y)); g.quadraticCurveTo(b.X(x + w * 0.6), b.Y(y + 0.12), b.X(x + w), b.Y(y)); g.arc(b.X(x + w), b.Y(y + 0.2), 0.2 * PX, 1.57, -2.4, true); g.stroke(); }
    b.ridge((x) => 2.5 + 0.3 * Math.sin(x * 0.5 + 1), ['#78bfd0', '#94d4cc'], 1.4);
    const mill = (x, y, k, c, t) => { g.fillStyle = c; g.beginPath(); g.moveTo(b.X(x - 0.34 * k), b.Y(y)); g.lineTo(b.X(x - 0.2 * k), b.Y(y + 1.3 * k)); g.lineTo(b.X(x + 0.2 * k), b.Y(y + 1.3 * k)); g.lineTo(b.X(x + 0.34 * k), b.Y(y)); g.fill(); g.fillStyle = '#3aa0bc'; g.beginPath(); g.moveTo(b.X(x - 0.28 * k), b.Y(y + 1.26 * k)); g.quadraticCurveTo(b.X(x), b.Y(y + 2.1 * k), b.X(x + 0.28 * k), b.Y(y + 1.26 * k)); g.fill(); for (let i = 0; i < 4; i++) { g.save(); g.translate(b.X(x), b.Y(y + 1.42 * k)); g.rotate(t + i * Math.PI / 2); g.fillStyle = i % 2 ? '#fff6e0' : '#f4cf6a'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-0.05 * k * PX, -1.15 * k * PX); g.lineTo(0.27 * k * PX, -1.1 * k * PX); g.lineTo(0.2 * k * PX, -0.2 * k * PX); g.fill(); g.restore(); } };
    // がけで 切れた、段々の丘
    for (const [y, c, top, off, ms] of [[2.35, '#a8937c', ['#8fd880', '#a6e48c'], 2, [[-8.2, 0.85, 0.3], [9.4, 0.9, 0.9]]], [1.5, '#b29c82', ['#8ad85e', '#a2e878'], 5, [[-4.6, 1.2, 0.6], [5.6, 1.3, 0.2]]]]) { const f = (x) => y + 0.42 * Math.sin(x * 0.42 + off) + 0.18 * Math.sign(Math.sin(x * 0.42 + off)); for (const [x, k, t] of ms) mill(x, f(x) - 0.05, k, '#f6ecd8', t); b.ridge(f, top, y - 0.4, '#5cb04a'); b.ridge((x) => f(x) - 0.46 - 0.05 * Math.sin(x * 5), [c, '#cbb596'], y - 1.6); }
    b.ridge((x) => 0.95 + 0.16 * Math.sin(x * 0.5 + 1), ['#9be36a', '#7ed453'], 0.1, '#5cb545');
    // たこ
    for (const [x, y, k, c, d, a] of [[-2.4, 3.5, 0.42, '#f0553c', '#ffd75a', 0.3], [3.6, 3.2, 0.34, '#3a8fd8', '#ffffff', -0.25], [-7.4, 4.3, 0.36, '#f2b93c', '#e2573f', 0.15], [7.6, 4.4, 0.3, '#7d62b8', '#ffe9a0', -0.1]]) { g.strokeStyle = '#fff8e8'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(b.X(x), b.Y(y)); g.quadraticCurveTo(b.X(x - 0.5), b.Y(y - 1.6), b.X(x - 2.2), b.Y(0.9)); g.stroke(); g.save(); g.translate(b.X(x), b.Y(y)); g.rotate(a); const q = k * PX; g.beginPath(); g.moveTo(0, -q * 1.2); g.lineTo(q, 0); g.lineTo(0, q * 1.2); g.lineTo(-q, 0); g.closePath(); g.fillStyle = c; g.fill(); g.strokeStyle = '#2a1626'; g.lineWidth = 4; g.stroke(); g.fillStyle = d; g.beginPath(); g.arc(0, 0, q * 0.42, 0, 7); g.fill(); g.stroke(); g.strokeStyle = c; g.lineWidth = 6; g.beginPath(); g.moveTo(0, q * 1.2); g.bezierCurveTo(q, q * 2, -q, q * 2.6, q * 0.4, q * 3.4); g.stroke(); g.restore(); }
    for (let i = 0; i < 70; i++) b.disc(-13 + r() * 26, 0.15 + r() * 0.7, 0.03 + r() * 0.035, ['#ffffff', '#ffd84a', '#8fd0ff'][i % 3]);
  },
};
export const GROUNDS = { gale: { base: '#84da58', spots: ['#74cc4c', '#9ae870', '#b0f084'], ring: '#f4f0e0', rim: '#3a98b8' } };
export const PROP = {
  gale: { kz_pin: [[-4.3, -3.2, 1.25], [4.5, -4.0, 1.25], [-6.6, -7.2, 1.2]], kz_rack: [[6.8, -7.6, 1.1]], kz_mill: [[-8.2, -11.6, 0.72]], kz_cairn: [[3.6, -7.4, 0.9]], kz_tree: [[8.6, -11, 1.1]], grass: [[-3.5, -0.4, 1.5], [3.6, 0.4, 1.5], [-2.2, -6.6, 1.4], [5, -5.6, 1.6]], flower_w: [[3.7, -1.4, 1.5], [-4.8, -4.8, 1.4]] },
};
export const LIGHTS = { gale: [0xfff6e0, 2.2, 0xe0f0ff, 1.8] };
export const FLOORS = {};
