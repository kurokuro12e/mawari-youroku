// 戦闘だけの舞台。場所ごとに、奥の一枚絵（空・山・海・森）と、手前の地面・置き物を作る。絵はすべてその場で描くオリジナル
import * as THREE from 'three';
import { addOutline, toonMaterial } from './toon.js';
import { RUINS, STEP } from './ruins.js';
import { floorDetail, groundDetail, patternOf, plantDetail } from './detail.js';
import { seasoned } from './weather.js';
import { FLOORS, GROUNDS, LIGHTS, PAINT, PROP } from './seaarena.js';

const W = 26, TALL = 11, UP = TALL - 7, PX = 2048 / W, BACK = -15, INK = '#2a1626';
export const themeOf = (area, boss) => (boss ? 'storm' : /森/.test(area) ? 'wood' : /なぎさ|湖|灯台/.test(area) ? 'shore' : /見晴らし|立ち岩/.test(area) ? 'hill' : 'field');
const seed = (n) => { let q = n; return () => (q = (q * 1664525 + 1013904223) >>> 0) / 4294967296; };

// ---- 筆。x,y は舞台の寸法（m）。y は上向き
function brush(g, h) {
  const X = (x) => (x + W / 2) * PX, Y = (y) => h - y * PX;
  const fill = (c, y0, y1) => { if (typeof c === 'string') return c; const k = g.createLinearGradient(0, Y(y1), 0, Y(y0)); c.forEach((v, i) => k.addColorStop(i / (c.length - 1), v)); return k; };
  // いま切りぬいた形の中に、草や葉の模様を重ねる
  const print = (name, k, a) => { const p = g.createPattern(patternOf(name), 'repeat'); p.setTransform(new DOMMatrix().scale(k)); g.globalCompositeOperation = 'overlay'; g.globalAlpha = a; g.fillStyle = p; g.fillRect(0, 0, W * PX, h); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; };
  return {
    X, Y, print,
    sky(c) { g.fillStyle = fill(c, 1.6, 5.4); g.fillRect(0, 0, W * PX, h); },
    glow(x, y, r, c) { const k = g.createRadialGradient(X(x), Y(y), 0, X(x), Y(y), r * PX); k.addColorStop(0, c); k.addColorStop(1, c.slice(0, 7) + '00'); g.fillStyle = k; g.fillRect(0, 0, W * PX, h); },
    disc(x, y, r, c) { g.fillStyle = c; g.beginPath(); g.arc(X(x), Y(y), r * PX, 0, 7); g.fill(); },
    // もくもくの雲。下がひらたく、影が一段
    cloud(x, y, k, a, b, rnd) {
      const p = [[-1.3, 0.16, 0.24], [-0.85, 0.34, 0.38], [-0.25, 0.5, 0.52], [0.42, 0.40, 0.44], [0.95, 0.22, 0.32], [1.35, 0.12, 0.2]].map(([u, v, r]) => [x + u * k, y + v * k * (0.85 + rnd() * 0.3), r * k * (0.9 + rnd() * 0.25)]);
      g.save(); g.beginPath(); g.rect(0, 0, W * PX, Y(y)); g.clip(); g.fillStyle = b; g.beginPath(); for (const [u, v, r] of p) { g.moveTo(X(u) + r * PX, Y(v)); g.arc(X(u), Y(v), r * PX, 0, 7); } g.fill();
      g.clip(); g.fillStyle = a; g.beginPath(); for (const [u, v, r] of p) { g.moveTo(X(u - 0.05 * k) + r * PX, Y(v + 0.15 * k)); g.arc(X(u - 0.05 * k), Y(v + 0.15 * k), r * PX, 0, 7); } g.fill(); g.restore();
    },
    // なめらかな尾根。f(x)=高さ
    ridge(f, c, low = 0, line) { g.fillStyle = fill(c, low, low + 2.4); g.beginPath(); g.moveTo(0, h); for (let x = -W / 2; x <= W / 2 + 0.01; x += 0.08) g.lineTo(X(x), Y(f(x))); g.lineTo(W * PX, h); g.closePath(); g.fill(); g.save(); g.clip(); print(line ? 'grass' : 'soil', line ? 0.42 : 0.9, line ? 0.62 : 0.34); g.restore(); if (line) { g.strokeStyle = line; g.lineWidth = 5; g.stroke(); } },
    // 雪をかぶった もみの木の並び
    pines(f, h0, step, c, hi, rnd) { for (let x = -W / 2; x < W / 2; x += step * (0.7 + rnd() * 0.7)) { const q = h0 * (0.7 + rnd() * 0.6), y = f(x) - 0.1; for (let i = 0; i < 4; i++) { const w = q * (0.34 - i * 0.07), y0 = y + q * i * 0.2, y1 = y0 + q * 0.4, tri = (k, s, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(X(x), Y(y1)); g.quadraticCurveTo(X(x + w * 0.35 * k), Y(y0 + q * 0.14), X(x + w * k), Y(y0 + s)); g.quadraticCurveTo(X(x), Y(y0 - q * 0.05 + s * 1.6), X(x - w * k), Y(y0 + s)); g.quadraticCurveTo(X(x - w * 0.35 * k), Y(y0 + q * 0.14), X(x), Y(y1)); g.fill(); }; tri(1, 0, c); tri(0.8, q * 0.07, hi); } } },
    // 丸い木の並び
    trees(f, r0, step, c, hi, rnd) {
      const all = new Path2D(), top = new Path2D(); for (let x = -W / 2; x < W / 2; x += step * (0.7 + rnd() * 0.6)) { const r = r0 * (0.75 + rnd() * 0.5), y = f(x) + r * 0.7; for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + x, q = r * (0.50 + 0.12 * Math.sin(i * 5 + x)), u = X(x + Math.cos(a) * r * 0.52), v = Y(y + Math.sin(a) * r * 0.56); all.moveTo(u + q * PX, v); all.arc(u, v, q * PX, 0, 7); } all.moveTo(X(x) + r * 0.7 * PX, Y(y)); all.arc(X(x), Y(y), r * 0.7 * PX, 0, 7); for (const [a, b, q] of [[-0.42, 0.36, 0.36], [0.05, 0.58, 0.42], [-0.05, 0.22, 0.38]]) { const u = X(x + a * r), v = Y(y + b * r); top.moveTo(u + q * r * PX, v); top.arc(u, v, q * r * PX, 0, 7); } }
      g.fillStyle = c; g.fill(all); g.save(); g.clip(all); g.fillStyle = hi; g.fill(top); print('leaf', Math.max(0.22, r0 * 0.55), 0.6); g.restore();
    },
  };
}
const paint = {
  field(b, r) {
    b.sky(['#4fb4ee', '#9adcf8', '#e6f8ee']); b.glow(-5, 4.6, 5, '#fffbe0cc'); b.disc(-5, 4.5, 0.5, '#fffdf0');
    for (const [x, y, k] of [[-1.6, 3.55, 0.95], [4.2, 3.9, 1.25], [-8.6, 3.3, 1.1], [9.6, 3.4, 1.0]]) b.cloud(x, y, k, '#ffffff', '#cfe8f8', r);
    b.ridge((x) => 2.75 + 0.55 * Math.sin(x * 0.42 + 1) + 0.22 * Math.sin(x * 1.1), ['#9fd4dc', '#b6e2d4'], 1.4); b.ridge((x) => 2.2 + 0.42 * Math.sin(x * 0.55 + 3.4) + 0.12 * Math.sin(x * 1.7), ['#8fd6a0', '#a8e09a'], 1);
    b.trees((x) => 1.75 + 0.3 * Math.sin(x * 0.7), 0.42, 0.62, '#4fae5c', '#6cc566', r); b.ridge((x) => 1.72 + 0.34 * Math.sin(x * 0.38 + 0.6), ['#9be36a', '#78d457'], 0.2, '#5cb545');
    for (let i = 0; i < 90; i++) { const x = -13 + r() * 26, y = 0.2 + r() * 1.2; b.disc(x, y, 0.03 + r() * 0.035, ['#ffffff', '#ffd84a', '#ff8fa8'][i % 3]); }
  },
  wood(b, r, g) {
    b.sky(['#2f7f63', '#5fb87a', '#c8ee9c']); b.glow(0.6, 3.4, 5.5, '#f6ffc0dd');
    b.trees(() => 2.2, 0.9, 0.9, '#6fbf78', '#8ed488', r);
    for (const [n, w, c, hi] of [[13, 0.26, '#4f9a68', '#62ad74'], [9, 0.46, '#2f6f52', '#3f8560']]) for (let i = 0; i < n; i++) { const x = -12.5 + 25 * (i + 0.2 + r() * 0.6) / n; if (n < 10 && Math.abs(x) < 2.2) continue; g.fillStyle = c; g.beginPath(); g.moveTo(b.X(x - w * 1.8), b.Y(0.6)); g.quadraticCurveTo(b.X(x - w * 0.6), b.Y(1.7), b.X(x - w * 0.55), b.Y(TALL)); g.lineTo(b.X(x + w * 0.55), b.Y(TALL)); g.quadraticCurveTo(b.X(x + w * 0.6), b.Y(1.7), b.X(x + w * 1.8), b.Y(0.6)); g.fill(); g.fillStyle = hi; g.fillRect(b.X(x - w * 0.4), b.Y(7), w * 0.22 * PX, 5.2 * PX); }
    g.save(); g.globalCompositeOperation = 'lighter'; for (const [x, w] of [[-3.4, 0.7], [-0.6, 1.1], [2.6, 0.6], [5.6, 0.9]]) { const k = g.createLinearGradient(0, b.Y(5.4), 0, b.Y(0.6)); k.addColorStop(0, '#f4ffb066'); k.addColorStop(1, '#f4ffb000'); g.fillStyle = k; g.beginPath(); g.moveTo(b.X(x + 0.6), b.Y(TALL)); g.lineTo(b.X(x + w + 0.6), b.Y(TALL)); g.lineTo(b.X(x + w * 2.6 - 1.6), b.Y(0.4)); g.lineTo(b.X(x - 1.9), b.Y(0.4)); g.fill(); } g.restore();
    for (const y of [8.6, 7.2, 5.9, 4.75]) b.trees(() => y, 0.95, 0.8, '#256349', '#2f7855', r); b.trees(() => 0.75, 0.5, 0.55, '#3a8f55', '#54ab60', r); b.ridge((x) => 0.95 + 0.14 * Math.sin(x * 0.9), ['#5fb458', '#4fa04f'], 0);
    for (let i = 0; i < 34; i++) b.disc(-12 + r() * 24, 1.2 + r() * 3.2, 0.025 + r() * 0.03, '#f8ffb0');
  },
  shore(b, r, g) {
    b.sky(['#2f9be6', '#86d2f8', '#eefaf4']); b.glow(4, 4.4, 5, '#fffbe0cc');
    for (const [x, y, k] of [[-3.2, 2.85, 1.7], [3.6, 2.9, 1.2], [-9, 2.9, 1.5], [9, 2.85, 1.9]]) b.cloud(x, y, k, '#ffffff', '#c3e4f8', r);
    b.ridge((x) => 2.62 + 0.62 * Math.exp(-((x + 5.6) ** 2) / 1.6) + 0.42 * Math.exp(-((x + 7.3) ** 2) / 1.1), ['#7fc9a8', '#8ed0b4'], 2.2);
    g.fillStyle = '#2b86cf'; const y0 = b.Y(2.62), k = g.createLinearGradient(0, y0, 0, b.Y(0)); k.addColorStop(0, '#2b86cf'); k.addColorStop(0.55, '#3fb0e0'); k.addColorStop(1, '#6fd8e4'); g.fillStyle = k; g.fillRect(0, y0, W * PX, 9e3);
    for (let i = 0; i < 120; i++) { const y = 2.5 - (i / 120) ** 1.4 * 2.5, w = 0.12 + (2.6 - y) * 0.34 * r(), x = -13 + r() * 26; g.strokeStyle = `rgba(255,255,255,${0.3 + r() * 0.45})`; g.lineWidth = 2 + (2.6 - y) * 2; g.lineCap = 'round'; g.beginPath(); g.moveTo(b.X(x), b.Y(y)); g.quadraticCurveTo(b.X(x + w / 2), b.Y(y + 0.04), b.X(x + w), b.Y(y)); g.stroke(); }
  },
  hill(b, r) {
    b.sky(['#5a7fd8', '#f7b58c', '#ffe6a8']); b.glow(3.4, 2.9, 6, '#fff0b0ee'); b.disc(3.4, 3.0, 0.62, '#fff8dc');
    for (const [x, y, k] of [[-4, 3.7, 1.4], [7.6, 3.6, 1.3], [0.4, 4.1, 0.8], [-10, 3.3, 1.2]]) b.cloud(x, y, k, '#ffe3c8', '#e8a0a0', r);
    const peak = (x, c, h, w) => Math.max(0, h * (1 - Math.abs(x - c) / w));
    b.ridge((x) => 1.9 + Math.max(peak(x, -5.4, 2.2, 3.6), peak(x, -1.4, 1.5, 3), peak(x, 7.4, 2, 3.8), peak(x, -10.6, 1.8, 3.2)) + 0.05 * Math.sin(x * 6), ['#a98cc8', '#e2a8b8'], 1.7); b.ridge((x) => 1.95 + 0.42 * Math.sin(x * 0.6 + 2) + 0.16 * Math.sin(x * 1.5), ['#8a9a70', '#c0b070'], 0.8);
    b.trees((x) => 1.45 + 0.22 * Math.sin(x * 0.6 + 2), 0.28, 0.75, '#6f8a4c', '#93a858', r); b.ridge((x) => 1.4 + 0.3 * Math.sin(x * 0.44 + 4), ['#d8c868', '#b8c458'], 0.2, '#92984a');
  },
  storm(b, r, g) {
    b.sky(['#1e2350', '#4a4a96', '#a890c8']); b.glow(-0.4, 3.4, 6, '#d8e4ffcc');
    g.lineCap = 'round'; for (let k = 0; k < 9; k++) { g.strokeStyle = ['#6e74b8aa', '#8f9ad6aa', '#c4d0f0aa'][k % 3]; g.lineWidth = 34 - k * 2.6; g.beginPath(); for (let a = 0; a < 5.2; a += 0.1) { const q = 0.5 + k * 0.52 + a * 0.2, x = -0.4 + Math.cos(a + k * 1.9) * q * 1.75, y = 3.5 + Math.sin(a + k * 1.9) * q * 0.46; a ? g.lineTo(b.X(x), b.Y(y)) : g.moveTo(b.X(x), b.Y(y)); } g.stroke(); }
    for (const [x, y, k] of [[-6, 3.6, 1.9], [6.4, 3.9, 2], [-11, 3.2, 1.6], [11, 3.1, 1.6]]) b.cloud(x, y, k, '#5c60a4', '#34366f', r);
    b.ridge((x) => 2.1 + 0.6 * Math.sin(x * 0.5 + 0.8) + 0.18 * Math.sin(x * 1.4), ['#474a8a', '#6a64a0'], 1.2); b.trees((x) => 1.4 + 0.25 * Math.sin(x * 0.8), 0.4, 0.6, '#35506e', '#456684', r); b.ridge((x) => 1.45 + 0.25 * Math.sin(x * 0.5 + 2), ['#5d8a80', '#4d7a74'], 0.2, '#345a5c');
  },
};
// 季節の主の空。summer=入道雲と陽炎、winter=白い夜と氷の山、clash=まん中で割れた空
Object.assign(paint, {
  summer(b, r, g) {
    b.sky(['#d8401e', '#ff9a34', '#ffe08a']); b.glow(3.6, 4.4, 8, '#fff2b0ff'); b.disc(3.6, 4.5, 1.15, '#fff8d8'); b.disc(3.6, 4.5, 0.95, '#ffffff');
    for (const [x, y, k] of [[-6.4, 2.5, 2.9], [-3.0, 2.5, 1.9], [8.8, 2.4, 2.7], [-11.4, 2.4, 2.4]]) { b.cloud(x, y, k, '#fff4dc', '#ffb070', r); b.cloud(x + 0.5, y + k * 0.62, k * 0.72, '#fffaf0', '#ffc48a', r); }
    b.ridge((x) => 1.95 + 0.35 * Math.sin(x * 0.5 + 1) + 0.12 * Math.sin(x * 1.6), ['#d87a3a', '#f0a850'], 1.1); b.ridge((x) => 1.45 + 0.2 * Math.sin(x * 0.5 + 3), ['#e8c050', '#d8a040'], 0.2, '#a8702a');
    g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 26; i++) { const y = 1.2 + r() * 1.5, x = -13 + r() * 26; g.strokeStyle = 'rgba(255,230,160,.16)'; g.lineWidth = 8 + r() * 14; g.beginPath(); for (let k = 0; k <= 4; k += 0.2) g.lineTo(b.X(x + k), b.Y(y + 0.05 * Math.sin(k * 5))); g.stroke(); } g.restore();
  },
  winter(b, r, g) {
    b.sky(['#23418c', '#7fb0e4', '#eaf6ff']); b.glow(-2.8, 4.3, 6.5, '#eefaffee'); b.disc(-2.8, 4.4, 0.85, '#ffffff');
    g.save(); g.globalCompositeOperation = 'lighter'; for (const [y, c] of [[5.4, '120,255,220'], [4.9, '150,190,255']]) for (let x = -13; x < 13; x += 0.16) { const h = 0.9 + 0.5 * Math.sin(x * 0.9 + y) + 0.3 * Math.sin(x * 2.3), y0 = y + 0.3 * Math.sin(x * 0.5 + y * 2), k = g.createLinearGradient(0, b.Y(y0 + h), 0, b.Y(y0 - 0.3)); k.addColorStop(0, `rgba(${c},0)`); k.addColorStop(0.75, `rgba(${c},.17)`); k.addColorStop(1, `rgba(${c},0)`); g.fillStyle = k; g.fillRect(b.X(x), b.Y(y0 + h), 0.17 * PX, (h + 0.3) * PX); } g.restore();
    const peak = (x, c, h, w) => Math.max(0, h * (1 - Math.abs(x - c) / w)), f = (x) => 1.9 + Math.max(peak(x, -6.6, 2.4, 3.8), peak(x, -10.8, 1.9, 3.2), peak(x, 5.6, 2.7, 3.6), peak(x, 9.8, 2.0, 3.4), peak(x, 1.4, 1.2, 2.6)) + 0.06 * Math.sin(x * 7);
    b.ridge(f, ['#8fb4e0', '#f4fbff'], 1.7); b.ridge((x) => f(x) - 0.55 - 0.2 * Math.abs(Math.sin(x * 3.1)), ['#7fa4d8', '#a8c8ec'], 1.4); b.pines((x) => 1.5 + 0.2 * Math.sin(x * 0.7), 1.05, 0.5, '#5f86b4', '#eef6ff', r); b.ridge((x) => 1.42 + 0.22 * Math.sin(x * 0.5 + 2), ['#dcecfb', '#f6fbff'], 0.2, '#9cbce0');
  },
  clash(b, r, g) {
    g.save(); g.beginPath(); g.rect(0, 0, W / 2 * PX, 9e3); g.clip(); paint.summer(b, r, g); g.restore(); g.save(); g.beginPath(); g.rect(W / 2 * PX, 0, W * PX, 9e3); g.clip(); paint.winter(b, r, g); g.restore();
    const crack = (w, c, n) => { g.strokeStyle = c; g.lineWidth = w; g.lineJoin = 'miter'; g.beginPath(); for (let i = 0; i <= n; i++) g.lineTo(b.X(i % 2 ? 0.34 : -0.3), b.Y(TALL - i * (TALL - 1) / n)); g.stroke(); };
    for (const [x, y, k] of [[-1.5, 5.0, 1.6], [1.7, 5.2, 1.7], [-1.3, 3.9, 1.3], [1.4, 3.8, 1.3], [0, 2.9, 1.4]]) b.cloud(x, y, k, '#8a70b0', '#4a3478', r); b.glow(0, 3.9, 3.2, '#f0dcffbb'); g.save(); g.shadowColor = '#c080ff'; g.shadowBlur = 40; crack(16, '#b890ff', 15); crack(7, '#ffffff', 15); g.restore();
  },
});
// あわいの大空洞。石柱の かべと、地の底の金の光
Object.assign(paint, {
  deep(b, r, g) {
    b.sky(['#0a0d1c', '#1c2038', '#5a3a1c']); b.glow(0, 1.6, 9, '#ffb83aaa');
    for (const [n, y0, y1, a, c] of [[34, 2.6, 5.2, '#1d2138', '#3a3428'], [26, 1.7, 3.9, '#2a2f4c', '#6a4a22']]) for (let i = 0; i < n; i++) { const w = 27 / n, x = -13.5 + i * w, h = y0 + r() * (y1 - y0) * (0.35 + 0.65 * Math.abs(x) / 13), k = g.createLinearGradient(0, b.Y(h), 0, b.Y(1.2)); k.addColorStop(0, a); k.addColorStop(1, c); g.fillStyle = k; g.fillRect(b.X(x), b.Y(h), w * PX - 3, (h - 1) * PX); g.fillStyle = '#8d90a866'; g.fillRect(b.X(x), b.Y(h), w * PX - 3, 6); g.fillStyle = '#0006'; g.fillRect(b.X(x + w * 0.62), b.Y(h), w * 0.38 * PX - 3, (h - 1) * PX); }
    for (let i = 0; i < 30; i++) { const w = 0.9, x = -13.5 + i * w, h = 0.6 + r() * 2.1, k = g.createLinearGradient(0, 0, 0, (h + UP) * PX); k.addColorStop(0, '#070a16'); k.addColorStop(1, '#2c3150'); g.fillStyle = k; g.fillRect(b.X(x), 0, w * PX - 3, (h + UP) * PX); }
    g.save(); g.shadowColor = '#ffc23a'; g.shadowBlur = 22; g.strokeStyle = '#ffe49a'; g.lineWidth = 5; g.lineJoin = 'round'; for (const x0 of [-9, -4.6, 3.2, 8.4]) { let x = x0; g.beginPath(); for (let y = 4.6; y > 1.2; y -= 0.42) { g.lineTo(b.X(x), b.Y(y)); x += (r() - 0.5) * 0.7; } g.stroke(); } g.restore();
    for (let i = 0; i < 70; i++) { g.fillStyle = ['#ffd98acc', '#9fe8ffaa'][i % 2]; g.beginPath(); g.arc(b.X(-13 + r() * 26), b.Y(3 + r() * 4), 2 + r() * 4, 0, 7); g.fill(); }
  },
});
// 遺跡の空。雲居=金の雲海、日輪=大きな夕日、歯車=赤い闇
Object.assign(paint, {
  sky(b, r) {
    b.sky(['#2a78d0', '#8ccaf2', '#fff0b8']); b.glow(0, 3.6, 7, '#fff4b0ee');
    for (const [x, y, k] of [[-3.4, 3.35, 1.5], [3.9, 4.6, 1.6], [-8.6, 4.0, 1.8], [9, 4.1, 1.7], [0.6, 5.3, 1.1]]) b.cloud(x, y, k, '#fff3b8', '#ffb83a', r);
    for (const [y, k, a, c] of [[2.6, 2.0, '#ffe58a', '#f0a02a'], [1.7, 2.5, '#fff6d0', '#ffc95a']]) for (let x = -12.5; x < 13; x += k * 1.25) b.cloud(x + r() * 0.8, y, k, a, c, r);
  },
  sun(b, r) {
    b.sky(['#b8302a', '#ff8a34', '#ffe48a']); b.glow(0, 3.7, 8, '#fff0a0ff'); b.disc(0, 3.9, 2.5, '#ffd24a'); b.disc(0, 3.9, 2.15, '#fff2b0');
    for (const [x, y, k] of [[-5, 4.6, 1.6], [5.4, 4.2, 1.7], [-9.6, 3.6, 1.7], [10, 3.7, 1.6]]) b.cloud(x, y, k, '#ffd9a0', '#e8603a', r);
    for (const [y, k, a, c] of [[2.5, 2.0, '#ffcf70', '#e8602a'], [1.6, 2.5, '#ffe9a8', '#f08a3a']]) for (let x = -12.5; x < 13; x += k * 1.25) b.cloud(x + r() * 0.8, y, k, a, c, r);
  },
  gear(b, r, g) {
    b.sky(['#120a1e', '#3c1230', '#b0303a']); b.glow(0, 3.2, 7, '#ff5a4acc');
    g.lineCap = 'butt'; for (const [x, y, q, n] of [[-6.2, 4.0, 2.0, 14], [6.4, 4.5, 2.4, 16], [1.2, 5.6, 1.2, 10]]) { g.strokeStyle = '#2a0f28'; g.lineWidth = q * 26; g.beginPath(); g.arc(b.X(x), b.Y(y), q * PX * 0.72, 0, 7); g.stroke(); g.lineWidth = q * 20; for (let a = 0; a < n; a++) { const t = a / n * Math.PI * 2; g.beginPath(); g.moveTo(b.X(x + Math.cos(t) * q * 0.8), b.Y(y + Math.sin(t) * q * 0.8)); g.lineTo(b.X(x + Math.cos(t) * q * 1.08), b.Y(y + Math.sin(t) * q * 1.08)); g.stroke(); } }
    for (const [x, y, k] of [[-3.4, 4.0, 1.6], [3.8, 3.6, 1.6], [-9.4, 3.5, 1.9], [10, 3.4, 1.8]]) b.cloud(x, y, k, '#5c2040', '#2a0f28', r);
    b.ridge((x) => 1.9 + 0.3 * Math.sin(x * 0.6 + 2), ['#1a0c1e', '#4a1830'], 1.1); b.glow(0, 1.2, 6, '#ff4a3a88');
  },
});
// 塔の中=石の壁と細窓と灯り、頂上=雲の海の上のあらし
Object.assign(paint, {
  tower(b, r, g) {
    b.sky(['#2a2450', '#4a4180', '#7a6cae']); const cs = ['#8e84b8', '#9a90c4', '#8379ae', '#a298ca'];
    for (let k = 0; k < 18; k++) for (let x = -14 + (k % 2) * 0.75; x < 14; x += 1.5) { const y = 0.6 + k * 0.6; g.fillStyle = cs[Math.floor(r() * 4)]; g.beginPath(); g.roundRect(b.X(x + 0.03), b.Y(y + 0.57), 1.44 * PX, 0.54 * PX, 9); g.fill(); g.fillStyle = '#ffffff22'; g.beginPath(); g.roundRect(b.X(x + 0.09), b.Y(y + 0.53), 1.32 * PX, 0.09 * PX, 5); g.fill(); }
    for (const x of [-9, -3.1, 3.1, 9]) { const win = (w, y0, y1, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(b.X(x - w), b.Y(y0)); g.lineTo(b.X(x - w), b.Y(y1)); g.arc(b.X(x), b.Y(y1), w * PX, Math.PI, 0); g.lineTo(b.X(x + w), b.Y(y0)); g.fill(); }; win(0.86, 2.2, 4.1, '#e6d3b0'); win(0.62, 2.4, 4.1, '#6aa8e0'); win(0.62, 2.4, 3.1, '#a8d4f4'); g.fillStyle = '#5a5088'; g.fillRect(b.X(x - 0.05), b.Y(4.7), 0.1 * PX, 2.3 * PX); g.fillRect(b.X(x - 0.62), b.Y(3.6), 1.24 * PX, 0.1 * PX); }
    for (const x of [-6, 0, 6, 12, -12]) { const k = g.createLinearGradient(b.X(x - 0.6), 0, b.X(x + 0.6), 0); k.addColorStop(0, '#7a70a6'); k.addColorStop(0.35, '#d6cff0'); k.addColorStop(1, '#6a6096'); g.fillStyle = k; g.fillRect(b.X(x - 0.55), 0, 1.1 * PX, 9e3); g.fillStyle = '#f2b638'; g.fillRect(b.X(x - 0.62), b.Y(4.95), 1.24 * PX, 0.16 * PX); g.fillStyle = '#35a29a'; g.fillRect(b.X(x - 0.62), b.Y(1.7), 1.24 * PX, 0.2 * PX); }
    for (const x of [-6, 0, 6]) b.glow(x, 3.6, 1.9, '#ffc85a88');
  },
  // ワスレの空。日がかくれ、金の光がふってくる
  omen(b, r, g) {
    b.sky(['#1a1030', '#3a2352', '#8a4a5e']); b.glow(0, 3.35, 5.4, '#ffca6acc');
    g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 15; i++) { const a = -2.0 + i * 0.285 + r() * 0.1, w = 0.035 + r() * 0.05, L = 12; g.fillStyle = `rgba(255,196,96,${0.05 + r() * 0.10})`; g.beginPath(); g.moveTo(b.X(0), b.Y(3.35)); g.lineTo(b.X(Math.sin(a - w) * L), b.Y(3.35 - Math.cos(a - w) * L)); g.lineTo(b.X(Math.sin(a + w) * L), b.Y(3.35 - Math.cos(a + w) * L)); g.fill(); } g.restore();
    b.disc(0, 3.35, 1.5, '#fff0b8'); b.disc(0, 3.35, 1.38, '#140a1e');
    for (const [y, k, a, c] of [[1.35, 1.5, '#4a3560', '#241638'], [0.9, 1.9, '#6a4668', '#38223f']]) for (let x = -12.5; x < 13; x += k * 1.2) b.cloud(x + r() * 0.8, y, k, a, c, r);
  },
  // 開眼。空が血の色にそまり、黒い日がひらく
  doom(b, r, g) {
    b.sky(['#12020a', '#5a0a1a', '#c42a2a']); b.glow(0, 3.35, 6.4, '#ff3a2acc');
    g.strokeStyle = '#1a0208'; for (let i = 0; i < 16; i++) { let a = i / 16 * 6.283 + r() * 0.2, x = Math.cos(a) * 1.6, y = 3.35 + Math.sin(a) * 1.6; for (let k = 0; k < 7; k++) { g.lineWidth = (7 - k) * 2.2; g.beginPath(); g.moveTo(b.X(x), b.Y(y)); a += (r() - 0.5) * 0.9; x += Math.cos(a) * 0.95; y += Math.sin(a) * 0.95; g.lineTo(b.X(x), b.Y(y)); g.stroke(); } }
    b.disc(0, 3.35, 1.62, '#ffd2a0'); b.disc(0, 3.35, 1.5, '#0c0206');
    for (const [y, k, a, c] of [[1.3, 1.5, '#5a1020', '#2a0410'], [0.85, 1.9, '#7a1826', '#3a0814']]) for (let x = -12.5; x < 13; x += k * 1.2) b.cloud(x + r() * 0.8, y, k, a, c, r);
  },
  // 宵あかり島。大きな月と、灯りのともった御殿
  yoi(b, r, g) {
    b.sky(['#0b0d33', '#33205e', '#8a3c62']); b.glow(-4.4, 4.9, 5, '#ffd98a99'); b.disc(-4.4, 4.9, 0.95, '#ffe9b4');
    for (let i = 0; i < 90; i++) { g.fillStyle = i % 3 ? '#ffffffaa' : '#ffe0a0cc'; g.beginPath(); g.arc(b.X(-13 + r() * 26), b.Y(3.4 + r() * 3.6), 1 + r() * 2.4, 0, 7); g.fill(); }
    b.glow(0, 2.6, 8, '#ff9a3a88'); const box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(b.X(x - w / 2), b.Y(y + h), w * PX, h * PX); };
    const roof = (y, w, h) => { g.fillStyle = '#241a4a'; g.beginPath(); g.moveTo(b.X(-w), b.Y(y + 0.14)); g.quadraticCurveTo(b.X(-w * 0.72), b.Y(y + 0.06), b.X(-w * 0.62), b.Y(y + h)); g.lineTo(b.X(w * 0.62), b.Y(y + h)); g.quadraticCurveTo(b.X(w * 0.72), b.Y(y + 0.06), b.X(w), b.Y(y + 0.14)); g.lineTo(b.X(w * 0.94), b.Y(y - 0.1)); g.lineTo(b.X(-w * 0.94), b.Y(y - 0.1)); g.fill(); g.strokeStyle = '#f0b93a'; g.lineWidth = 5; g.beginPath(); g.moveTo(b.X(-w * 0.94), b.Y(y - 0.1)); g.lineTo(b.X(w * 0.94), b.Y(y - 0.1)); g.stroke(); };
    for (const [y, w, h, n] of [[1.0, 9.6, 1.5, 9], [3.0, 6.4, 1.1, 7], [4.6, 3.8, 0.9, 5]]) { box(0, y, w, h, '#8a2434'); for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * w / n; box(x, y + 0.14, w / n * 0.74, h * 0.74, '#ffce6a'); box(x, y + 0.14, w / n * 0.06, h * 0.74, '#8a2434'); box(x, y + h * 0.5, w / n * 0.74, 0.05, '#8a2434'); } roof(y + h + 0.06, w * 0.68, 0.62); }
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const x = s * (5.6 + i * 1.35), y = 2.9 - 0.25 * Math.sin(i * 1.1); b.glow(x, y, 0.95, '#ffb04a99'); g.fillStyle = '#ffd98a'; g.beginPath(); g.ellipse(b.X(x), b.Y(y), 0.2 * PX, 0.27 * PX, 0, 0, 7); g.fill(); g.fillStyle = '#5a1c30'; g.fillRect(b.X(x - 0.12), b.Y(y + 0.32), 0.24 * PX, 0.07 * PX); g.fillRect(b.X(x - 0.12), b.Y(y - 0.25), 0.24 * PX, 0.07 * PX); }
    box(0, 0, 27, 1.05, '#2a1838'); for (let x = -13; x < 13; x += 0.62) { box(x, 0.4, 0.1, 0.95, '#b8323a'); } box(0, 1.28, 27, 0.1, '#e0483a');
  },
  // くろがね村。さびの雲の下の、たたら場と 火の見やぐら
  kuro(b, r, g) {
    b.sky(['#3a1a1c', '#8a4226', '#e09a4e']); b.glow(3.9, 4.4, 5.5, '#ffb05a99'); b.disc(3.9, 4.4, 0.8, '#ffdc9a');
    for (const [y, k, a, c] of [[5.6, 2.0, '#5e2a22', '#3a1618'], [4.9, 1.6, '#7e3a26', '#52221c']]) for (let x = -12.5; x < 13; x += k * 1.7) b.cloud(x + r() * 1.2, y + r() * 0.5, k, a, c, r);
    const poly = (c, p) => { g.fillStyle = c; g.beginPath(); for (const [x, y] of p) g.lineTo(b.X(x), b.Y(y)); g.closePath(); g.fill(); }, box = (x, y, w, h, c) => poly(c, [[x - w / 2, y], [x + w / 2, y], [x + w / 2, y + h], [x - w / 2, y + h]]), rust = (x, y, w, h, n) => { for (let i = 0; i < n; i++) { g.fillStyle = ['#a84a1ecc', '#c8662acc', '#4a1a12bb'][i % 3]; g.beginPath(); g.ellipse(b.X(x - w / 2 + r() * w), b.Y(y + r() * h), (0.06 + r() * 0.2) * PX, (0.1 + r() * 0.34) * PX, 0, 0, 7); g.fill(); } };
    const hill = (y, h, c, s) => { const p = [[-14, 0]]; for (let x = -14; x <= 14; x += 0.5) p.push([x, y + h * (Math.sin(x * 0.5 + s) * 0.5 + Math.sin(x * 1.13 + s * 2) * 0.28)]); p.push([14, 0]); poly(c, p); }; hill(2.5, 0.9, '#7a3a2a', 1); hill(1.9, 0.7, '#5e2a24', 4);
    const roof = (x, y, w, h, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(b.X(x - w * 0.62), b.Y(y - 0.1)); g.quadraticCurveTo(b.X(x - w * 0.36), b.Y(y + 0.06), b.X(x - w * 0.30), b.Y(y + h)); g.lineTo(b.X(x + w * 0.30), b.Y(y + h)); g.quadraticCurveTo(b.X(x + w * 0.36), b.Y(y + 0.06), b.X(x + w * 0.62), b.Y(y - 0.1)); g.closePath(); g.fill(); g.strokeStyle = '#2a1016'; g.lineWidth = 5; g.stroke(); rust(x, y, w * 0.7, h * 0.9, 16); };
    for (const s of [-1, 1]) { box(s * 1.9, 3.5, 0.62, 2.7, '#5a2c28'); box(s * 1.9, 6.1, 0.82, 0.2, '#3a1a1c'); rust(s * 1.9, 3.5, 0.5, 2.4, 9); } box(0, 0.6, 6.4, 2.3, '#8a5440'); rust(0, 0.7, 6, 2, 26); roof(0, 2.9, 7.2, 1.35, '#5c3034'); box(0, 4.2, 3.0, 0.6, '#744436'); roof(0, 4.75, 3.9, 0.8, '#5c3034'); g.fillStyle = '#1e0c10'; g.beginPath(); g.arc(b.X(0), b.Y(1.9), 0.62 * PX, 0, 7); g.fill(); box(0, 0.6, 0.8, 1.2, '#1e0c10'); b.glow(0, 1.5, 1.6, '#ff6a2a55');
    for (const [x, w] of [[-5.6, 3.2], [-9.2, 3.6], [5.9, 3.0], [9.8, 3.8]]) { box(x, 0.5, w, 1.3, '#9a6450'); rust(x, 0.5, w, 1.2, 12); box(x - w * 0.2, 0.75, w * 0.22, 0.6, '#2a1218'); box(x + w * 0.2, 0.75, w * 0.22, 0.6, '#2a1218'); roof(x, 1.8, w * 1.05, 0.95, '#63343a'); }
    for (const s of [-1, 1]) poly('#4a2226', [[7.6 + s * 0.75, 0.5], [7.6 + s * 0.95, 0.5], [7.6 + s * 0.42, 4.5], [7.6 + s * 0.28, 4.5]]); for (const y of [1.4, 2.4, 3.4]) box(7.6, y, 1.5 - y * 0.22, 0.1, '#4a2226'); box(7.6, 4.4, 1.3, 0.14, '#4a2226'); roof(7.6, 5.1, 1.7, 0.55, '#5c3034'); g.fillStyle = '#b8642a'; g.beginPath(); g.arc(b.X(7.6), b.Y(4.84), 0.17 * PX, 0, 7); g.fill();
    box(0, 0, 27, 0.7, '#6a3424'); for (let i = 0; i < 90; i++) { g.fillStyle = ['#9a4a24', '#57271d', '#b8642c'][i % 3]; g.beginPath(); g.ellipse(b.X(-13 + r() * 26), b.Y(r() * 0.66), 12 + r() * 30, 4 + r() * 8, 0, 0, 7); g.fill(); }
  },
  roof(b, r) {
    b.sky(['#2c3a86', '#6a7cc8', '#cfd8f6']); b.glow(0, 3.6, 7, '#eaf2ffcc');
    for (const [x, y, k] of [[-4.6, 4.7, 1.5], [5, 5.0, 1.6], [-9.4, 4.2, 1.7], [9.8, 3.35, 1.6]]) b.cloud(x, y, k, '#aab4e4', '#6c78b8', r);
    for (const [y, k, a, c] of [[2.7, 1.9, '#c4cef2', '#8c98d2'], [1.8, 2.4, '#e6ecff', '#aab6e4']]) for (let x = -12.5; x < 13; x += k * 1.2) b.cloud(x + r() * 0.8, y, k, a, c, r);
  },
});
// 遺跡の模型を、敵のうしろに石のしるしが来るように置く。手前の門や柱は、カメラをふさぐので けずる
const SHIFT = -2.2, trimmed = {};
function near(geo, name) {
  return trimmed[name] ??= (() => {
    const g = geo.clone(), p = g.attributes.position, ix = g.index ? [...g.index.array] : [...Array(p.count).keys()], out = [];
    for (let i = 0; i < ix.length; i += 3) { const t = [ix[i], ix[i + 1], ix[i + 2]], y = (p.getY(t[0]) + p.getY(t[1]) + p.getY(t[2])) / 3, z = (p.getZ(t[0]) + p.getZ(t[1]) + p.getZ(t[2])) / 3; if (y < 0.12 || z < 1.2) out.push(...t); }
    g.setIndex(out); return g;
  })();
}
// 地面。base=地の色 spots=まだら ring=味方の輪の色
const GROUND = {
  kuro: { base: '#9a5c3c', spots: ['#87482c', '#ac6a42', '#74402c'], ring: '#f0b050', rim: '#4a1e18' },
  tower: { base: '#a79dc8', spots: ['#9c92be', '#b2a8d2', '#aaa0cc'], ring: '#f2c85a', rim: '#6a5f96' }, roof: { base: '#8f9ad0', spots: ['#8691c8', '#9aa5da', '#8f9ad0'], ring: '#ffd45a', rim: '#4f5a9a' }, omen: { base: '#6a5a8a', spots: ['#5e4f7e', '#766696', '#6a5a8a'], ring: '#ffd45a', rim: '#3a2a55' }, doom: { base: '#7a3a4a', spots: ['#6a3040', '#8a4454', '#7a3a4a'], ring: '#ff5a4a', rim: '#2a0812' },
  yoi: { base: '#7a4638', spots: ['#7a4638', '#7a4638', '#7a4638'], ring: '#f0b93a', rim: '#a83a34' },
  summer: { base: '#e0b04a', spots: ['#d4a23e', '#eac05c', '#f0cc70'], ring: '#ff7a2a', rim: '#a8401a' }, winter: { base: '#e6f1fc', spots: ['#d6e6f8', '#f4faff', '#dcebfa'], ring: '#5fb8f0', rim: '#3a6cb0' }, deep: { base: '#5c6078', spots: ['#535770', '#686c86', '#747890'], ring: '#ffc23a', rim: '#6a4212' }, clash: { base: '#b8a0b8', spots: ['#ac94b0', '#c4acc0', '#b8a0c4'], ring: '#ffd45a', rim: '#5a3a78' },
  field: { base: '#78d457', spots: ['#6cc94e', '#8ae062', '#9be86c'], ring: '#e2c58c', rim: '#c9a566' }, wood: { base: '#4fa04f', spots: ['#458f49', '#5cb058', '#6cb85c'], ring: '#a88a5c', rim: '#7f6640' },
  shore: { base: '#f4dfa4', spots: ['#ecd292', '#fae9ba', '#f0d89a'], ring: '#d8b070', rim: '#b98f52' }, hill: { base: '#b8c458', spots: ['#a8b44c', '#c8d068', '#d4cc70'], ring: '#d8a878', rim: '#b07f54' }, storm: { base: '#5b7f86', spots: ['#51737c', '#688d92', '#74989a'], ring: '#b8b4cc', rim: '#7f7c9c' },
  sky: { base: '#fff0cc', spots: ['#ffe6b0', '#fffaf0', '#ffdf9c'], ring: '#ffd45a', rim: '#a87a1e' }, sun: { base: '#f0a050', spots: ['#e88a3e', '#ffc06a', '#ffb050'], ring: '#ff9a3a', rim: '#9a3a1a' }, gear: { base: '#2c2440', spots: ['#241c36', '#3a2f50', '#4a1e38'], ring: '#ff4a4a', rim: '#5a1020' },
};
function ground(theme) {
  const c = document.createElement('canvas'), p = 58, D = 26, g = (c.width = W * p, c.height = D * p, c.getContext('2d')), o = GROUND[theme], r = seed(31), X = (x) => (x + W / 2) * p, Z = (z) => (z - BACK) * p;
  g.fillStyle = o.base; g.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < 210; i++) { g.fillStyle = o.spots[i % 3]; g.beginPath(); g.ellipse(r() * c.width, r() * c.height, 18 + r() * 60, 10 + r() * 24, 0, 0, 7); g.fill(); }
  if (theme === 'tower' || theme === 'roof' || theme === 'omen' || theme === 'doom') for (let z = 0, k = 0; z < c.height; z += 66, k++) for (let x = -(k % 2) * 58; x < c.width; x += 116) { const v = r(); g.fillStyle = v < 0.5 ? `rgba(20,10,50,${0.02 + v * 0.22})` : `rgba(255,255,255,${(v - 0.5) * 0.28})`; g.fillRect(x, z, 116, 66); g.fillStyle = 'rgba(30,20,60,.42)'; g.fillRect(x, z, 116, 3.4); g.fillRect(x, z, 3.4, 66); g.fillStyle = 'rgba(255,255,255,.30)'; g.fillRect(x + 3.4, z + 3.4, 112, 2.4); }
  if (theme === 'yoi') for (let z = 0; z < c.height; z += 30) for (let x = -r() * 200; x < c.width;) { const w = 150 + r() * 200; g.fillStyle = ['#84503e', '#75463a', '#90583f', '#6c4034'][Math.floor(r() * 4)]; g.fillRect(x + 1.5, z + 1.5, w - 3, 27); x += w; }
  if (theme === 'clash') for (const [x0, c0] of [[0, '#e0b04a'], [1, '#e6f1fc']]) { const k = g.createLinearGradient(X(-5), 0, X(5), 0); k.addColorStop(x0 ? 0.45 : 0, c0 + (x0 ? '00' : '')); k.addColorStop(x0 ? 1 : 0.55, c0 + (x0 ? '' : '00')); g.fillStyle = k; g.fillRect(0, 0, c.width, c.height); }
  if (theme === 'summer' || theme === 'clash') { g.strokeStyle = '#a8703088'; g.lineWidth = 4; for (let i = 0; i < 46; i++) { let x = r() * (theme === 'clash' ? c.width * 0.42 : c.width), z = r() * c.height, a = r() * 6; g.beginPath(); g.moveTo(x, z); for (let k = 0; k < 4; k++) { a += (r() - 0.5) * 1.6; x += Math.cos(a) * 30; z += Math.sin(a) * 18; g.lineTo(x, z); } g.stroke(); } }
  if (theme === 'shore') { const edge = (x, k) => Z(-6.6 + k) + 14 * Math.sin(x * 0.012 + k * 3) + 7 * Math.sin(x * 0.031); for (const [k, col] of [[0.75, '#e3c684'], [0.28, '#ffffff'], [0, '#a8ecec'], [-1.2, '#6fd8e4']]) { g.fillStyle = col; g.beginPath(); g.moveTo(0, 0); for (let x = 0; x <= c.width; x += 12) g.lineTo(x, edge(x, k)); g.lineTo(c.width, 0); g.fill(); } }
  if (theme === 'storm') { g.strokeStyle = '#46646e'; g.lineWidth = 5; for (let k = 1; k < 6; k++) { g.beginPath(); g.arc(X(0), Z(2.75), (2.6 + k * 1.9) * p, 0, 7); g.stroke(); for (let a = 0; a < 7 + k * 4; a++) { const t = a / (7 + k * 4) * Math.PI * 2 + k * 0.3; g.beginPath(); g.moveTo(X(Math.cos(t) * (2.6 + k * 1.9)), Z(2.75 + Math.sin(t) * (2.6 + k * 1.9))); g.lineTo(X(Math.cos(t) * (4.5 + k * 1.9)), Z(2.75 + Math.sin(t) * (4.5 + k * 1.9))); g.stroke(); } } }
  for (const [w, col] of [[0.42, o.rim], [0.32, o.ring]]) { g.lineWidth = w * p; g.strokeStyle = col; g.beginPath(); g.arc(X(0), Z(2.75), 1.75 * p, 0, 7); g.stroke(); }
  return c;
}
const flat = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const PROPS = {
  kuro: { kr_house_a: [[-7.8, -9.6, 0.62]], kr_anvil: [[-4.3, -4.0, 1.0]], kr_keys: [[4.9, -5.6, 0.9]], rock: [[4.4, -2.2, 0.9], [-6.2, -5.6, 1.0]], kr_lamp: [[-3.5, -6.2, 1.0], [6.6, -7.4, 1.0]] },
  yoi: { lantern: [[-3.9, -4.4, 1.15], [3.9, -4.4, 1.15], [-4.9, -0.8, 1.15], [4.9, -0.8, 1.15]] },
  tower: { tw_pillar: [[-4.6, -5.4, 1.15], [4.6, -5.4, 1.15]], tw_lamp: [[-3.4, -4.4, 0.95], [3.4, -4.4, 0.95]], tw_arch: [[0, -11.5, 1.05]], tw_stair: [[0, -11.6, 1.05]] },
  field: { windmill: [[-5.6, -12.4, 0.62]], sails: [], fence: [[4.4, -8.4, 1.1], [7.1, -8.6, 1.1]], tree: [[6.6, -10.4, 1.15], [-7.8, -8.4, 1.2]], flower_r: [[-3.35, -2.6, 1.5], [4.2, -3.4, 1.5], [-3.4, -5.4, 1.3]], flower_w: [[3.7, -1.4, 1.5], [-4.8, -4.2, 1.4], [2.7, -6.2, 1.3]], grass: [[-3.5, -0.4, 1.5], [3.6, 0.4, 1.5], [-2.2, -6.6, 1.4], [5, -5.6, 1.6]] },
  wood: { tree2: [[-5.6, -7.2, 1.7], [5.9, -7.6, 1.75], [-7.6, -11, 1.7], [8, -11, 1.6]], rock: [[4.4, -2.6, 1]], grass: [[-3.6, -1, 1.6], [3.5, 0.2, 1.6], [-4.6, -3.2, 1.7], [2.6, -6.4, 1.5]] },
  shore: { rock: [[-4.4, -3.4, 1.2], [4.7, -4.6, 1.5], [6.4, -7.8, 1.9]], boulder: [[-6.4, -8.6, 0.72]], barrel: [[3.35, -1.6, 0.9]], lighthouse: [[5.6, -13.6, 0.42]], grass: [[-3.8, -0.6, 1.5], [-4.9, -2.2, 1.4]] },
  hill: { boulder: [[-5.4, -7.6, 1.05], [5.8, -8.8, 1.2], [8.6, -11, 1.4]], rock: [[-3.35, -2.7, 1.2], [4.5, -3.8, 1.1], [3.2, -7.8, 0.9]], grass: [[-3.6, -0.5, 1.6], [3.7, 0.2, 1.5], [-2.6, -6.8, 1.6], [5, -5.6, 1.5]], flower_w: [[-4.6, -4.8, 1.4], [3.8, -1.6, 1.4]] },
  summer: { boulder: [[-6.2, -8.2, 1.0], [6.4, -9, 1.2]], rock: [[-4.6, -3.2, 1.1], [4.8, -4.4, 1.3]], tree: [[8.2, -11, 1.2], [-8.6, -11, 1.3]], grass: [[-3.6, -0.6, 1.6], [3.6, 0.2, 1.6], [-2.4, -6.6, 1.5], [5, -5.6, 1.6]] }, winter: { boulder: [[-6.2, -8.2, 1.1], [6.6, -9, 1.2]], rock: [[-4.6, -3.4, 1.1], [4.9, -4.2, 1.2]], tree2: [[8.2, -10.6, 1.5], [-8.4, -10.6, 1.6], [5.4, -12, 1.4]], grass: [[-3.6, -0.6, 1.3], [3.7, 0.2, 1.3]] }, deep: { dp_low: [[-5.6, -4.6, 0.9], [5.8, -5.2, 1.0], [-3.8, -10, 0.9], [4.4, -10.4, 0.9]], dp_cliff: [[-8.4, -10.5, 0.85], [8.6, -11, 0.9]] }, clash: { boulder: [[-6.2, -8.2, 1.1], [6.6, -8.8, 1.2]], rock: [[-4.6, -3.4, 1.1], [4.9, -4.2, 1.2]], tower: [[0, -14.2, 0.62]] },
  storm: { boulder: [[-6, -8.4, 1.0], [6.2, -8.8, 1.1]], lantern: [[-3.9, -4.4, 1.15], [3.9, -4.4, 1.15], [-4.9, -0.8, 1.15], [4.9, -0.8, 1.15]], rock: [[-5.2, -5.6, 1.1], [5.4, -5.8, 1.2]], tower: [[0, -14.2, 0.62]] },
};
export const LIGHT = { kuro: [0xffd0a0, 2.05, 0xe8c0a8, 1.55], yoi: [0xffdcae, 2.05, 0xc8b4ec, 1.6], summer: [0xffe4b0, 2.35, 0xffe2c8, 1.7], winter: [0xe8f2ff, 2.05, 0xd4e4ff, 1.85], deep: [0xffe6b8, 2.05, 0xc4c0e4, 1.55], clash: [0xfff0e8, 2.1, 0xe0d4f8, 1.65], tower: [0xfff0d8, 2.0, 0xd8d0f8, 1.7], roof: [0xf4f6ff, 2.15, 0xd4dcff, 1.75], omen: [0xffdca0, 1.95, 0xb8a4e0, 1.35], doom: [0xffb0a0, 1.9, 0xb87898, 1.25], field: [0xfff3dc, 2.1, 0xdfe6ff, 1.75], wood: [0xf4ffd0, 1.95, 0xd0f0dc, 1.65], shore: [0xfffbe8, 2.2, 0xdff0ff, 1.8], hill: [0xffe0b0, 2.2, 0xf0dcf0, 1.65], storm: [0xe4e6ff, 1.95, 0xc4c8f4, 1.6], sky: [0xfff2c8, 2.2, 0xe6e8ff, 1.75], sun: [0xffd8a0, 2.25, 0xffd8c8, 1.6], gear: [0xffc8c0, 1.9, 0xb898c0, 1.35] };
export const SEASONAL = { summer: [1, 0, 999, 0], winter: [0, 1, -999, 0], clash: [1, 1, 0, 0] };      // 季節の主の舞台では、草木も その季節の色になる
export const HIGH = ['roof', 'omen', 'doom'];                          // 塔のてっぺんの空
// 床の材質。書いていない所は、草や砂
const FLOOR = { kuro: 'stone', tower: 'stone', roof: 'stone', omen: 'stone', doom: 'stone', storm: 'stone', deep: 'stone', gear: 'stone', winter: 'snow', yoi: 'plank' };
Object.assign(paint, PAINT); Object.assign(GROUND, GROUNDS); Object.assign(PROPS, PROP); Object.assign(LIGHT, LIGHTS); Object.assign(FLOOR, FLOORS);      // 章ごとの島の舞台
let green = null; const leafy = () => (green ??= seasoned(plantDetail(toonMaterial({ vertexColors: true, gloss: 0.22 })), 'arena-leaf'));
export class Arena {
  constructor(theme, parts, wmat) {
    this.theme = theme; this.obj = new THREE.Group(); this.own = [];
    const c = document.createElement('canvas'); c.width = 2048; c.height = Math.round(TALL * PX); const g = c.getContext('2d'); paint[theme](brush(g, c.height), seed(9), g);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(W, TALL), new THREE.MeshBasicMaterial({ map: flat(c), fog: false, toneMapped: false })); back.position.set(0, TALL / 2, BACK); this.obj.add(back); this.own.push(back); { const [R, G, B] = g.getImageData(8, 2, 1, 1).data, q = new THREE.PlaneGeometry(W * 2, 24), v = new THREE.Color(`rgb(${R},${G},${B})`), m = new THREE.Mesh(q, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false })); q.setAttribute('color', new THREE.Float32BufferAttribute([0, 1, 2, 3].flatMap(() => v.toArray()), 3)); m.material.color = back.material.color; m.position.set(0, TALL / 2 + 11.98, -0.02); back.add(m); this.own.push(m); }   // 仲間になる場面や巨影の戦いは、カメラが上まで写す。色は絵と同じ物を使い、時刻の色にも一緒にそまる
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, 26).rotateX(-Math.PI / 2), seasoned(FLOOR[theme] ? floorDetail(toonMaterial({ map: flat(ground(theme)) }), FLOOR[theme]) : groundDetail(toonMaterial({ map: flat(ground(theme)) })), 'floor-' + (FLOOR[theme] || 'grass'), true)); floor.position.z = BACK + 13; floor.receiveShadow = true; this.obj.add(floor); this.own.push(floor);
    const ruin = theme === 'frost' ? { light: 0xbfe8ff } : RUINS.find((r) => r.part === theme);
    if (theme === 'tower' && parts.glow_flame) for (const [x, z, k] of PROPS.tower.tw_lamp) { const m = new THREE.Mesh(parts.glow_flame, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })); m.position.set(x, 0, z); m.scale.setScalar(k); this.obj.add(m); }
    if (HIGH.includes(theme) && parts.tw_roof) {                       // 頂上は、歩いている時と同じ模型。手前の胸壁は けずる
      floor.visible = false; for (const [n, basic] of [['tw_roof', 0], ['glow_roof', 1]]) { const q = near(parts[n], n), m = new THREE.Mesh(q, basic ? new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }) : wmat), a = q.attributes.color; m.position.z = 1.6; m.scale.setScalar(0.88); if (!basic) { m.receiveShadow = m.castShadow = true; addOutline(m, 1.8, (i) => a.getW(i)); } this.obj.add(m); }
      for (const [r0, r1, c, y] of [[1.52, 1.98, GROUND[theme].rim, 0.03], [1.6, 1.9, GROUND[theme].ring, 0.035]]) { const m = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: c })); m.position.set(0, y, 2.75); this.obj.add(m); }
    }
    if (ruin) {
      floor.position.y = -STEP; back.position.y -= STEP; const den = parts['den_' + theme], g = den || parts['ruin_' + theme], w = den ? parts['glowden_' + theme] : parts['glow_' + theme];
      if (g) { const q = near(g, (den ? 'den' : '') + theme), a = q.attributes.color, m = new THREE.Mesh(q, wmat); m.position.z = SHIFT; m.castShadow = m.receiveShadow = true; addOutline(m, 2, a && ((i) => a.getW(i))); this.obj.add(m); } else floor.position.y = 0;
      if (w) { const m = new THREE.Mesh(w, new THREE.MeshBasicMaterial(den ? { vertexColors: true, toneMapped: false } : { color: ruin.light })); m.position.z = SHIFT; this.obj.add(m); }
      for (const [r0, r1, c, y] of [[1.52, 1.98, GROUND[theme].rim, 0.045], [1.6, 1.9, GROUND[theme].ring, 0.05]]) { const m = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: c })); m.position.set(0, y, 2.75); this.obj.add(m); }
    }
    if (/cave/.test(theme)) for (const [name, list] of Object.entries(PROPS[theme])) { const e = parts[name.replace('dm_', 'dng_')]; if (e && e !== parts[name]) for (const [x, z, k] of list) { const m = new THREE.Mesh(e, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })); m.position.set(x, 0, z); m.scale.setScalar(k); m.rotation.y = x; this.obj.add(m); } }
    for (const [name, list] of Object.entries(PROPS[theme] || {})) { const geo = parts[name]; if (!geo) continue; for (const [x, z, k] of list) { const m = new THREE.Mesh(geo, /tree|grass|flower|bush/.test(name) ? leafy() : theme === 'kuro' && parts.rust ? parts.rust : wmat), a = geo.attributes.color; m.position.set(x, 0, z); m.scale.setScalar(k); m.rotation.y = ['fence', 'tower', 'lighthouse', 'windmill'].includes(name) ? 0 : x; m.castShadow = true; addOutline(m, 1.8, a && ((i) => a.getW(i))); this.obj.add(m); } }
  }
  dispose() { this.obj.removeFromParent(); for (const m of this.own) { m.material.map?.dispose(); m.material.dispose(); m.geometry.dispose(); } }
}
