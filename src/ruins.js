// 大将の遺跡。場所・足もとの高さ・当たりだけ（画面を持たない）。模型は tools/blender/ruins.py、見た目は ruinview.js
import { SOLID } from './ruinsolid.js';
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const STEP = 0.62;                                          // 地面から、石だたみの上の面までの高さ
// y=地面の高さ、light=めざめた時の光の色、id は名所の名前（やしろの id は、前のセーブのまま）
export const RUINS = [
  { id: 'kumoi', legend: 'tenshou', name: '雲居の遺跡', part: 'sky', x: -47, z: -142, y: 9, light: 0xffd45a },
  { id: 'yashiro', legend: 'houou', name: '日輪の遺跡', part: 'sun', x: 1000, z: -2, y: 2.3, light: 0xff8a2a },
  { id: 'haguruma', legend: 'quadra', name: '歯車の遺跡', part: 'gear', x: 12, z: -152, y: 1.4, light: 0xff3b3b },
];
export const ruinOf = (legend) => RUINS.find((r) => r.legend === legend);
export const ruinNear = (x, z, d) => RUINS.find((r) => Math.hypot(x - r.x, z - r.z) < d);
// 遺跡のまわりの地面を、たいらにならす
export function level(x, z, h) { const r = ruinNear(x, z, 25); return r ? h + (r.y - h) * sm(25, 11.5, Math.hypot(x - r.x, z - r.z)) : h; }
// 石だたみの段の高さ（乗っていなければ null）
export function deckAt(x, z) { const r = ruinNear(x, z, 8.8); return r ? r.y + STEP * sm(8.75, 7.4, Math.hypot(x - r.x, z - r.z)) : null; }
export const solids = (r) => SOLID[r.part].map(([x, z, k]) => ({ x: r.x + x, z: r.z + z, r: k }));
