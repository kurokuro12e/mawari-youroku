// 章ごとの島の、戦いの舞台。絵はすべてその場で描くオリジナル（使い方は arena.js と同じ）
const W = 26, PX = 2048 / W;
export const PAINT = {
  // かざおり島。夕やけ色の砂漠に、赤い岩の台地と 風車ポンプ、空いっぱいの たこ。砂あらしが ふきぬける
  gale(b, r, g) {
    b.sky(['#2a7fd0', '#8ec4e0', '#ffdca0']); b.glow(5.4, 4.2, 6, '#fff4c8d8'); b.disc(5.4, 4.4, 0.62, '#fff8dc');
    for (const [x, y, k] of [[-4.6, 4.6, 1.3], [8.8, 5.2, 1.1], [-10.4, 4.2, 1.2]]) b.cloud(x, y, k, '#fff6e4', '#f4cfa4', r);
    const mesa = (x, y, w, h, c) => { const X = (q) => b.X(x + q * w), Y = (q) => b.Y(y + q * h), pts = [[-0.72, 0], [-0.52, 0.34], [-0.44, 0.42], [-0.40, 0.96], [-0.34, 1], [0.35, 1], [0.41, 0.94], [0.45, 0.42], [0.56, 0.30], [0.74, 0]]; g.save(); g.beginPath(); pts.forEach(([p, q]) => g.lineTo(X(p), Y(q))); g.closePath(); g.clip(); for (let i = 0; i < 9; i++) { g.fillStyle = c[i % c.length]; g.beginPath(); g.moveTo(X(-1), Y(1 - i / 9 + 0.02)); for (let j = 0; j <= 14; j++) g.lineTo(X(-1 + j / 7), Y(1 - i / 9 + 0.018 * Math.sin(j * 1.7 + i))); g.lineTo(X(1), Y(0)); g.lineTo(X(-1), Y(0)); g.fill(); } g.fillStyle = '#5a1e2c40'; g.fillRect(X(0.16), Y(1), w * PX, h * PX); g.restore(); };
    for (const q of [[-9.2, 1.6, 4.6, 2.6], [-1.6, 1.7, 3.4, 1.7], [3.4, 1.7, 2.0, 2.4], [10.2, 1.6, 4.4, 2.1]]) mesa(...q, ['#e0a088', '#d8917c', '#e8ae94']);
    b.ridge((x) => 1.9 + 0.16 * Math.sin(x * 0.5 + 1), ['#f2c88c', '#ecb878'], 1.2);
    for (const q of [[-6.2, 1.35, 3.4, 3.3], [7.6, 1.3, 3.0, 2.9]]) mesa(...q, ['#d4683e', '#c0552f', '#e48850', '#b24a2e']);
    const mill = (x, y, k, t) => { g.strokeStyle = '#7a4630'; g.lineCap = 'round'; for (const [p, q, w] of [[[-0.42, 0], [-0.1, 1.7], 0.07], [[0.42, 0], [0.1, 1.7], 0.07], [[-0.34, 0.5], [0.24, 1.0], 0.04], [[0.34, 0.5], [-0.24, 1.0], 0.04], [[-0.32, 0.5], [0.32, 0.5], 0.04], [[-0.22, 1.05], [0.22, 1.05], 0.04]]) { g.lineWidth = w * k * PX; g.beginPath(); g.moveTo(b.X(x + p[0] * k), b.Y(y + p[1] * k)); g.lineTo(b.X(x + q[0] * k), b.Y(y + q[1] * k)); g.stroke(); } g.fillStyle = '#2f9fb0'; g.beginPath(); g.moveTo(b.X(x), b.Y(y + 1.78 * k)); g.lineTo(b.X(x + 0.95 * k), b.Y(y + 2.1 * k)); g.lineTo(b.X(x + 0.95 * k), b.Y(y + 1.5 * k)); g.fill(); for (let i = 0; i < 12; i++) { g.save(); g.translate(b.X(x), b.Y(y + 1.78 * k)); g.rotate(t + i * Math.PI / 6); g.fillStyle = i % 2 ? '#fff6e0' : '#e0533a'; g.beginPath(); g.moveTo(-0.03 * k * PX, -0.1 * k * PX); g.lineTo(-0.15 * k * PX, -0.72 * k * PX); g.lineTo(0.12 * k * PX, -0.72 * k * PX); g.lineTo(0.03 * k * PX, -0.1 * k * PX); g.fill(); g.restore(); } b.disc(x, y + 1.78 * k, 0.1 * k, '#f2b93c'); };
    mill(-3.1, 1.5, 1.25, 0.2); mill(3.9, 1.45, 0.95, 0.5); b.ridge((x) => 1.45 + 0.18 * Math.sin(x * 0.42 + 2), ['#f4c682', '#eab468'], 0.7);
    const cac = (x, y, k) => { for (const [c, w] of [['#2a7a48', 0.30], ['#4cae60', 0.20]]) { g.strokeStyle = c; g.lineWidth = w * k * PX; g.lineCap = g.lineJoin = 'round'; for (const q of [[[0, 0], [0, 1.5]], [[0, 0.55], [0.42, 0.6], [0.44, 1.1]], [[0, 0.8], [-0.4, 0.82], [-0.42, 1.25]]]) { g.beginPath(); q.forEach(([p, h]) => g.lineTo(b.X(x + p * k), b.Y(y + h * k))); g.stroke(); } } b.disc(x, y + 1.62 * k, 0.1 * k, '#ff7aa8'); }; cac(-9.6, 1.1, 1.1); cac(-0.9, 1.25, 0.6); cac(9.9, 1.0, 1.25); cac(6.2, 1.2, 0.6);
    for (const [x, y, k, c, d, a] of [[-1.6, 4.2, 0.40, '#f0553c', '#ffd75a', 0.3], [2.4, 3.9, 0.32, '#3a8fd8', '#ffffff', -0.25], [-8.0, 5.3, 0.34, '#2fa8b0', '#fff0c0', 0.15]]) { g.strokeStyle = '#fff8e8'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(b.X(x), b.Y(y)); g.quadraticCurveTo(b.X(x - 0.5), b.Y(y - 1.6), b.X(x - 2.2), b.Y(1.3)); g.stroke(); g.save(); g.translate(b.X(x), b.Y(y)); g.rotate(a); const q = k * PX; g.beginPath(); g.moveTo(0, -q * 1.2); g.lineTo(q, 0); g.lineTo(0, q * 1.2); g.lineTo(-q, 0); g.closePath(); g.fillStyle = c; g.fill(); g.strokeStyle = '#2a1626'; g.lineWidth = 4; g.stroke(); g.fillStyle = d; g.beginPath(); g.arc(0, 0, q * 0.42, 0, 7); g.fill(); g.stroke(); g.strokeStyle = c; g.lineWidth = 6; g.beginPath(); g.moveTo(0, q * 1.2); g.bezierCurveTo(q, q * 2, -q, q * 2.6, q * 0.4, q * 3.4); g.stroke(); g.restore(); }
    g.lineCap = 'round'; for (let i = 0; i < 26; i++) { const x = -13 + r() * 22, y = 0.9 + r() * 3.6, w = 1.4 + r() * 2.6; g.strokeStyle = i % 2 ? '#fff4d490' : '#ffe0a470'; g.lineWidth = 2 + r() * 4; g.beginPath(); g.moveTo(b.X(x), b.Y(y)); g.quadraticCurveTo(b.X(x + w * 0.6), b.Y(y + 0.14), b.X(x + w), b.Y(y)); g.stroke(); }
    b.ridge((x) => 0.95 + 0.16 * Math.sin(x * 0.5 + 1), ['#f8d090', '#f0bd72'], 0.1, '#d08c4c'); for (let i = 0; i < 60; i++) b.disc(-13 + r() * 26, 0.15 + r() * 0.7, 0.03 + r() * 0.04, ['#d88c50', '#fff0c8', '#c8703c'][i % 3]);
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
export const GROUNDS = { stars: { base: '#8088dc', spots: ['#747cd0', '#949cec', '#8a90e2'], ring: '#ffd75a', rim: '#2a2470' }, gale: { base: '#f0bd72', spots: ['#e4a85c', '#f8cf8c', '#eab468'], ring: '#fff0cc', rim: '#b0552f' } };
export const PROP = {
  stars: { hs_lamp: [[-4.1, -3.4, 1.15], [4.3, -4.0, 1.15]], hs_crystal: [[-6.4, -6.6, 1.0], [6.9, -7.2, 1.1]], hs_tree: [[-8.8, -10.6, 1.3], [8.8, -11, 1.35]], hs_dial: [[3.8, -9.0, 0.7]], hs_star: [[-4.4, -8.4, 0.9]] },
  gale: { kz_pin: [[-4.3, -3.2, 1.25]], kz_cactus: [[4.4, -3.6, 0.95], [-3.9, -0.6, 0.6]], kz_wagon: [[7.0, -8.4, 1.0]], kz_barrel: [[-6.6, -6.4, 0.95]], kz_skull: [[4.2, -7.6, 1.0]], kz_tree: [[-8.4, -10.6, 1.15], [9.2, -12, 1.2]] },
};
export const LIGHTS = { stars: [0xece4ff, 2.1, 0xc8bcff, 1.8], gale: [0xffeccc, 2.2, 0xffeedc, 1.75] };
export const FLOORS = {};

// ---- 洞くつの舞台。cave=坑道（ランプの灯り） icecave=氷の間（青い氷）
const cavern = (o) => (b, r, g) => {
  b.sky(o.sky); b.glow(0, 2.3, 7.5, o.far); b.glow(-5.6, 2.6, 4, o.lamp); b.glow(5.8, 2.9, 4.2, o.lamp);
  const wall = (k, base, amp) => (x) => base + amp * Math.abs(x / 13) ** 1.5 * 3.4 + 0.24 * Math.sin(x * 1.3 + k) + 0.13 * Math.sin(x * 3.1 + k * 2);
  // おくへ つづく道の丸い口
  g.save(); g.fillStyle = o.hole; g.beginPath(); g.ellipse(b.X(0), b.Y(1.5), 2.5 * b.X(1) - 2.5 * b.X(0), 2.15 * (b.X(1) - b.X(0)), 0, 0, 7); g.fill(); g.restore(); b.glow(0, 2.0, 2.3, o.lamp);
  b.ridge(wall(0.4, 1.7, 1.25), o.w1, 1.2, o.line); b.ridge(wall(2.2, 1.25, 0.9), o.w2, 0.6, o.line);
  // 天井から さがる つらら石。先は丸く
  const u = b.X(1) - b.X(0); for (const [n, c, lo, hi, w] of [[17, o.c1, 4.5, 6.2, 0.55], [12, o.c2, 5.1, 7.2, 0.95]]) for (let i = 0; i < n; i++) {
    const x = -13 + 26 * (i + 0.2 + r() * 0.6) / n, tip = lo + r() * (hi - lo) * (1 - 0.35 * Math.abs(x) / 13), q = w * (0.7 + r() * 0.6), k = g.createLinearGradient(b.X(x - q), 0, b.X(x + q), 0); k.addColorStop(0, c[0]); k.addColorStop(0.35, c[1]); k.addColorStop(1, c[0]);
    g.fillStyle = k; g.beginPath(); g.moveTo(b.X(x - q * 1.5), 0); g.bezierCurveTo(b.X(x - q * 0.7), b.Y(tip + 1.9), b.X(x - q * 0.3), b.Y(tip + 0.5), b.X(x - 0.07), b.Y(tip)); g.arc(b.X(x), b.Y(tip), 0.07 * u, Math.PI, 0, true); g.bezierCurveTo(b.X(x + q * 0.3), b.Y(tip + 0.5), b.X(x + q * 0.7), b.Y(tip + 1.9), b.X(x + q * 1.5), 0); g.fill();
  }
  for (let i = 0; i < 46; i++) { const x = -13 + r() * 26, y = 1.5 + r() * 3.6; b.glow(x, y, 0.10 + r() * 0.16, o.spark); b.disc(x, y, 0.018 + r() * 0.02, '#ffffff'); }
};
PAINT.cave = cavern({ sky: ['#2a1a26', '#5a3430', '#a8683c'], far: '#ffb45a99', lamp: '#ffc06a88', hole: '#2c1822', w1: ['#6c4238', '#8f5c42'], w2: ['#7c4c3a', '#a06a48'], line: '#4a2a2a', c1: ['#3c2430', '#6a4238'], c2: ['#2a1826', '#553430'], spark: '#ffc45acc' });
PAINT.icecave = cavern({ sky: ['#16264e', '#2f5c98', '#86c4ea'], far: '#c8f0ffaa', lamp: '#a8e4ff88', hole: '#1a3468', w1: ['#4a7cb8', '#8cc4e8'], w2: ['#6aa0d4', '#b4def4'], line: '#30588c', c1: ['#3a6aa8', '#9ad4f4'], c2: ['#28508c', '#78b8e4'], spark: '#d8f6ffcc' });
PAINT.firecave = (b, r, g) => {
  cavern({ sky: ['#12060c', '#34101a', '#8a2a1c'], far: '#ff5a1a88', lamp: '#ff6a2a66', hole: '#1c080e', w1: ['#341a26', '#642f36'], w2: ['#44222c', '#7c4040'], line: '#1e0c14', c1: ['#220e18', '#4c2630'], c2: ['#160810', '#381a26'], spark: '#ffb44acc' })(b, r, g);
  // 岩かべを つたう 溶岩の滝と、柱のような岩
  for (const [x, h, w] of [[-3.5, 4.7, 0.62], [3.9, 5.0, 0.72], [-9, 4.2, 0.6], [9.6, 4.4, 0.6]]) { b.glow(x, 2.4, 3.4, '#ff6a22bb'); for (const [k, c] of [[1.22, '#7a1c10'], [1, '#f0521a'], [0.62, '#ff9a34'], [0.26, '#ffe07a']]) { g.fillStyle = c; g.beginPath(); g.moveTo(b.X(x - w * k * 0.6), b.Y(h)); g.bezierCurveTo(b.X(x - w * k * 0.5), b.Y(h - 1.3), b.X(x - w * k * 1.1), b.Y(h - 2.2), b.X(x - w * k * 1.5), b.Y(0.9)); g.lineTo(b.X(x + w * k * 1.5), b.Y(0.9)); g.bezierCurveTo(b.X(x + w * k * 0.9), b.Y(h - 2.3), b.X(x + w * k * 0.7), b.Y(h - 1.2), b.X(x + w * k * 0.6), b.Y(h)); g.quadraticCurveTo(b.X(x), b.Y(h + 0.25 * k), b.X(x - w * k * 0.6), b.Y(h)); g.fill(); } }
  for (let x = -12.6; x < 13; x += 0.62) { const h = 1.15 + 0.5 * Math.abs(Math.sin(x * 1.7)) + r() * 0.35, k = g.createLinearGradient(b.X(x - 0.34), 0, b.X(x + 0.34), 0); k.addColorStop(0, '#2c1620'); k.addColorStop(0.45, '#6a3c40'); k.addColorStop(1, '#24101a'); g.fillStyle = k; g.strokeStyle = '#1a0a12'; g.lineWidth = 3; g.beginPath(); g.moveTo(b.X(x - 0.34), b.Y(0)); g.lineTo(b.X(x - 0.34), b.Y(h - 0.1)); g.lineTo(b.X(x - 0.15), b.Y(h)); g.lineTo(b.X(x + 0.18), b.Y(h)); g.lineTo(b.X(x + 0.34), b.Y(h - 0.12)); g.lineTo(b.X(x + 0.34), b.Y(0)); g.fill(); g.stroke(); }
};
Object.assign(GROUNDS, { firecave: { base: '#6e4a4a', spots: ['#5e3c40', '#805a56', '#94442c'], ring: '#ffb04a', rim: '#3a1418' }, cave: { base: '#8a5c46', spots: ['#7a4e3c', '#9a6a50', '#6e4638'], ring: '#f0b050', rim: '#4a2a22' }, icecave: { base: '#a8d4ee', spots: ['#98c6e6', '#bce2f6', '#8cbce0'], ring: '#ffffff', rim: '#4a80b8' } });
Object.assign(LIGHTS, { firecave: [0xffd8b0, 2.15, 0xe8b0a8, 1.6], cave: [0xffdcb0, 2.1, 0xd8b8b0, 1.55], icecave: [0xf0f8ff, 2.1, 0xc0dcff, 1.75] });
Object.assign(FLOORS, { firecave: 'stone', cave: 'stone', icecave: 'stone' });
Object.assign(PROP, {
  firecave: { dm_yougan: [[-5.1, -4.6, 1.15], [5.6, -6.0, 1.4], [-8.2, -8.6, 1.6]], dm_hashira: [[5.0, -3.2, 0.9], [-6.9, -6.6, 1.3], [8.2, -9.4, 1.6]], dm_rubble: [[-4.0, -2.0, 0.9]] },
  cave: { dm_cart: [[-5.2, -4.8, 1.0]], dm_ore: [[4.6, -3.4, 1.1], [-7.4, -8.4, 1.5]], dm_barrel: [[6.3, -6.2, 1.1]], dm_crates: [[7.6, -9.0, 1.15]], dm_rubble: [[-4.2, -2.2, 1.0], [5.2, -7.8, 1.3]], dm_stalag: [[-6.6, -6.4, 1.1]], dm_frame: [[0, -11.6, 1.5]] },
  icecave: { dm_ice: [[-5.3, -4.8, 1.25], [5.6, -5.4, 1.4], [-7.6, -9.2, 1.9], [8.0, -9.6, 1.9]], dm_icicle: [[4.4, -2.6, 0.9], [-4.3, -2.2, 0.8]], dm_rubble: [[6.8, -7.4, 1.2]] },
});
