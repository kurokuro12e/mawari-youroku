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
  // ほしふり台。天の川の下に、雲の海と 天文台の影
  stars(b, r, g) {
    b.sky(['#0c0a34', '#3a2c8c', '#8a68d0']); b.glow(4.2, 3.4, 7, '#b48cffb0'); b.glow(-5, 4.6, 6, '#4a8ce890');
    g.save(); g.translate(b.X(0), b.Y(4.4)); g.rotate(-0.24); for (let i = 0; i < 420; i++) { const x = (r() - 0.5) * 30 * PX, y = (r() + r() + r() - 1.5) * 1.5 * PX; g.fillStyle = ['#ffffff', '#ffe8b0', '#b8e4ff', '#ffc4ec'][i % 4] + (i % 3 ? '70' : 'd0'); g.beginPath(); g.arc(x, y, 0.8 + r() * 2.0, 0, 7); g.fill(); } g.restore();
    const star = (x, y, k, c) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, m = (i % 2 ? 0.45 : 1) * k * PX; g.lineTo(b.X(x) + Math.sin(a) * m, b.Y(y) - Math.cos(a) * m); } g.fill(); }, C = [[-7.4, 4.9], [-6.1, 5.5], [-4.9, 4.9], [-5.3, 3.8], [-3.4, 4.2]], D = [[2.2, 5.2], [3.5, 5.7], [4.6, 5.1], [5.9, 5.5], [5.1, 4.3]]; for (const q of [C, D]) { g.strokeStyle = '#ffe8a0a0'; g.lineWidth = 2.5; g.beginPath(); q.forEach(([x, y]) => g.lineTo(b.X(x), b.Y(y))); g.stroke(); q.forEach(([x, y], i) => { b.glow(x, y, 0.5, '#fff0b0a0'); star(x, y, i % 2 ? 0.13 : 0.19, '#fff2b8'); }); }
    for (const [x, y, l] of [[-1.2, 5.6, 2.4], [8.6, 4.9, 2.0], [-10.2, 4.0, 1.7]]) { const k = g.createLinearGradient(b.X(x), b.Y(y), b.X(x + l), b.Y(y + l * 0.45)); k.addColorStop(0, '#ffffff'); k.addColorStop(0.3, '#ffe89ab0'); k.addColorStop(1, '#ffe89a00'); g.strokeStyle = k; g.lineCap = 'round'; g.lineWidth = 6; g.beginPath(); g.moveTo(b.X(x), b.Y(y)); g.lineTo(b.X(x + l), b.Y(y + l * 0.45)); g.stroke(); star(x, y, 0.2, '#fffbe0'); }
    for (const [x, y, k] of [[-10.5, 2.0, 2.0], [-5.8, 1.9, 1.6], [-1.0, 1.9, 2.0], [4.4, 2.0, 1.7], [9.6, 2.0, 2.2]]) b.cloud(x, y, k, '#b49ae8', '#6a54b8', r);
    b.ridge((x) => 1.7 + 0.25 * Math.sin(x * 0.55 + 2), ['#4a3ca0', '#5f52bc'], 1.0);
    const dome = (x, y, k) => { g.fillStyle = '#2a2470'; g.fillRect(b.X(x - 0.62 * k), b.Y(y + 1.0 * k), 1.24 * k * PX, 1.1 * k * PX); g.fillStyle = '#3c36a0'; g.beginPath(); g.arc(b.X(x), b.Y(y + 1.0 * k), 0.72 * k * PX, Math.PI, 0); g.fill(); g.save(); g.translate(b.X(x + 0.06 * k), b.Y(y + 1.3 * k)); g.rotate(0.62); g.fillStyle = '#7a3a5c'; g.fillRect(-0.13 * k * PX, -1.15 * k * PX, 0.26 * k * PX, 1.1 * k * PX); g.fillStyle = '#f4bf3c'; g.fillRect(-0.17 * k * PX, -1.22 * k * PX, 0.34 * k * PX, 0.14 * k * PX); g.restore(); g.fillStyle = '#f4bf3c'; g.fillRect(b.X(x - 0.76 * k), b.Y(y + 1.06 * k), 1.52 * k * PX, 0.1 * k * PX); g.fillStyle = '#ffe08a'; for (const s of [-0.34, 0, 0.34]) g.fillRect(b.X(x + (s - 0.07) * k), b.Y(y + 0.72 * k), 0.14 * k * PX, 0.3 * k * PX); }; dome(-7.6, 1.85, 1.15); dome(7.9, 1.8, 0.8);
    b.ridge((x) => 1.15 + 0.2 * Math.sin(x * 0.5 + 1), ['#8088dc', '#747cd0'], 0.1, '#4a50ac'); for (let i = 0; i < 90; i++) { const x = -13 + r() * 26, y = 0.15 + r() * 0.9; b.disc(x, y, 0.025 + r() * 0.035, ['#ffe89a', '#9ae8ff', '#ffb4dc'][i % 3]); }
  },
};
export const GROUNDS = { stars: { base: '#8088dc', spots: ['#747cd0', '#949cec', '#8a90e2'], ring: '#ffd75a', rim: '#2a2470' }, gale: { base: '#84da58', spots: ['#74cc4c', '#9ae870', '#b0f084'], ring: '#f4f0e0', rim: '#3a98b8' } };
export const PROP = {
  stars: { hs_lamp: [[-4.1, -3.4, 1.15], [4.3, -4.0, 1.15]], hs_crystal: [[-6.4, -6.6, 1.0], [6.9, -7.2, 1.1]], hs_tree: [[-8.8, -10.6, 1.3], [8.8, -11, 1.35]], hs_dial: [[3.8, -9.0, 0.7]], hs_star: [[-4.4, -8.4, 0.9]] },
  gale: { kz_pin: [[-4.3, -3.2, 1.25], [4.5, -4.0, 1.25], [-6.6, -7.2, 1.2]], kz_rack: [[6.8, -7.6, 1.1]], kz_mill: [[-8.2, -11.6, 0.72]], kz_cairn: [[3.6, -7.4, 0.9]], kz_tree: [[8.6, -11, 1.1]], grass: [[-3.5, -0.4, 1.5], [3.6, 0.4, 1.5], [-2.2, -6.6, 1.4], [5, -5.6, 1.6]], flower_w: [[3.7, -1.4, 1.5], [-4.8, -4.8, 1.4]] },
};
export const LIGHTS = { stars: [0xece4ff, 2.1, 0xc8bcff, 1.8], gale: [0xfff6e0, 2.2, 0xe0f0ff, 1.8] };
export const FLOORS = {};
