// 五彩の島。めぐり島から船で渡る、五色の鳥の島。地形と場所だけ（画面を持たない）
// めぐり島と同じ座標の、ずっと東（x=1000 のあたり）に置いてあり、land.js が場所で切りかえる
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
import { level, ruinNear } from './ruins.js';
import * as GS from './goshiki.js';
export const OX = 1000, ISLE_WATER = -0.4;
export const IG = { x0: OX - 88, z0: -88, w: 176, h: 176, c: 1.6 };
export const onIsle = (x) => x > 500;
const R = 68, at = (deg, r = 39) => ({ x: OX + Math.sin(deg * Math.PI / 180) * r, z: Math.cos(deg * Math.PI / 180) * r });
// 五つの色の土地。南（船着き場）から時計と反対まわり
export const LANDS = [
  { id: 'aka', name: 'ほのおの野', bird: 'shamo', ...at(36), col: [240, 150, 92], dark: [214, 104, 62], leaf: 0xf0672a, leaf2: 0xffa030, grass: 0xf09048, badge: '#e2432f' },
  { id: 'ki', name: 'いかずちの丘', bird: 'raizuku', ...at(108), col: [248, 220, 104], dark: [230, 184, 62], leaf: 0xf2b81e, leaf2: 0xffe05a, grass: 0xf4d050, badge: '#dc9a10' },
  { id: 'shiro', name: 'ゆきの峰', bird: 'fubuki', ...at(180), col: [240, 247, 255], dark: [206, 224, 246], leaf: 0xcfe4fa, leaf2: 0xffffff, grass: 0xe2f0ff, badge: '#7aa6d8' },
  { id: 'kuro', name: 'よいやみの森', bird: 'yata', ...at(252), col: [138, 120, 196], dark: [100, 82, 164], leaf: 0x5d45a4, leaf2: 0x8d6ad0, grass: 0x8a70cc, badge: '#5a3fae' },
  { id: 'ao', name: 'しずくの池', bird: 'sagi', ...at(324), col: [112, 214, 196], dark: [70, 184, 176], leaf: 0x2aa6b0, leaf2: 0x6adcd0, grass: 0x58ccc0, badge: '#2f86d8' },
];
export const YASHIRO = { x: OX, z: -2 }, ISLE_PIER = { x: OX, z0: 62, z1: 71 };
export const ISLE_MARKS = [{ id: 'yashiro', name: '日輪の遺跡', isle: true, ...YASHIRO }, ...LANDS.map((l) => ({ id: l.id, name: l.name, isle: true, x: l.x, z: l.z })), { id: 'some', name: 'そめいろ村', isle: true, x: OX, z: 39 }, { id: 'port2', name: '島の船着き場', isle: true, x: OX, z: 60 }];
// 鐘つき堂。正面は東（やしろの側）。さびに のまれている間、鐘は草地に ころがっている
export const BELL = { x: OX - 13, z: 5.5, down: { x: OX + 13.6, z: 15 } };
export const atBell = (p) => Math.hypot(p.x - BELL.x - 3.4, p.z - BELL.z) < 1.7;
export function isleCoast(x, z) {
  const u = x - OX, a = Math.atan2(z, u); return R * (1 + 0.05 * Math.sin(3 * a + 0.4) + 0.035 * Math.sin(5 * a + 1.1) + 0.015 * Math.sin(9 * a)) - Math.hypot(u, z);
}
// その場所の色の土地と、濃さ（まん中の草地では 0）
export function landOf(x, z) {
  const wob = 3.5 * Math.sin(x * 0.17 + 1) * Math.cos(z * 0.15) + 1.6 * Math.sin(x * 0.41 + z * 0.33), ds = LANDS.map((l) => Math.hypot(x - l.x, z - l.z)); let k = 0;
  ds.forEach((d, i) => { if (d < ds[k]) k = i; }); const near = ds[k], next = Math.min(...ds.filter((_, i) => i !== k));
  const c = Math.hypot(x - OX, z), dock = sm(9, 4, Math.abs(x - OX)) * sm(20, 34, z);
  return { l: LANDS[k], k, t: sm(15, 20, c + wob) * sm(0, 5, next - near + wob * 0.6) * (1 - dock) * (1 - GS.inVillage(x, z)) };
}
const bump = (x, z, p, h, r) => h * Math.exp(-((x - p.x) ** 2 + (z - p.z) ** 2) / r);
export const pool = (x, z) => Math.hypot((x - LANDS[4].x) / 11, (z - LANDS[4].z + 1) / 8);
function raw(x, z) {
  const e = isleCoast(x, z); if (e < 0) return Math.max(-4, ISLE_WATER - 0.05 + 0.15 * e);
  let h = 0.5 + 0.35 * (1 + Math.sin(x * 0.12) * Math.cos(z * 0.10)) + bump(x, z, YASHIRO, 1.5, 120) + bump(x, z, LANDS[0], 2.2, 130) + bump(x, z, LANDS[1], 7.5, 210) + bump(x, z, LANDS[2], 9.5, 260) + bump(x, z, { x: OX + 17, z: -48 }, 6, 90) + bump(x, z, LANDS[3], 1.6, 160);
  h = h * sm(5, 22, e) - 0.45 * (1 - sm(0, 12, e));
  const q = pool(x, z); if (q < 1.9) h = h * sm(0.95, 1.9, q) - 0.85 * sm(1.08, 0.5, q) + bump(x, z, LANDS[4], 1.75, 6);
  return GS.shape(x, z, level(x, z, h));
}
const NX = Math.round(IG.w / IG.c) + 1, NZ = Math.round(IG.h / IG.c) + 1; let H = null;
export function isleGrid() {                                       // はじめて渡るまで作らない
  if (!H) { H = new Float32Array(NX * NZ); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) H[j * NX + i] = raw(IG.x0 + i * IG.c, IG.z0 + j * IG.c); }
  return { NX, NZ, H };
}
export function isleName(x, z) {
  const u = ruinNear(x, z, 13); if (u) return u.name;
  if (GS.inVillage(x, z) > 0.5) return 'そめいろ村'; if (Math.hypot(x - GS.GATE.x, z - GS.GATE.z) < 8) return '五彩の大水門';
  const q = landOf(x, z); if (q.t > 0.5) return q.l.name; return isleCoast(x, z) < 10 ? '五彩のなぎさ' : '五彩の草地';
}
export const isleWoods = (x, z) => { const q = landOf(x, z), d = Math.hypot(x - q.l.x, z - q.l.z); return q.t * [0.22, 0.10, 0.20, 0.75, 0.16][q.k] * sm(8, 13, d); };
export const ISLE_PATHS = [[[0, 62], [1, 50], [-1, 34], [0, 22], [0, 11]], [[0, 23], [-6, 21.5], [-11.5, 17.6]], [[0, 43.5], [5, 43.5], [10.5, 43.5], [14, 43]], ...LANDS.map((l) => { const x = l.x - OX, z = l.z; return [[x * 0.22, z * 0.22], [x * 0.45 + z * 0.06, z * 0.45 - x * 0.06], [x * 0.68, z * 0.68], [x * 0.84, z * 0.84]]; })].map((p) => p.map(([x, z]) => [x + OX, z]));
