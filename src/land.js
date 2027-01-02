// めぐり島の地形。海に囲まれた島なので、見えない壁はない。画面を持たず、テストからも使う
import { areaOf as yoiArea, onYoi } from './yoi.js';
import { areaOf as dunArea, dunY, onDun } from './dun.js';
import { areaOf as kuroArea, kuroY, onKuro } from './kuro.js';
import { areaOf as seaArea, onSea, seaY } from './sea.js';
import { deck as isleDeck } from './goshiki.js';
import { IG, ISLE_MARKS, ISLE_PIER, isleCoast, isleGrid, isleName, isleWoods, onIsle } from './isle.js';
import { floorAt, onTower } from './tower.js';
import { homeAt, indoors } from './homes.js';
import { areaOf, deepY, onDeep } from './deep.js';
import { RUINS, deckAt, level, ruinNear } from './ruins.js';
export const G = { x0: -132, z0: -200, w: 264, h: 268, c: 1.6 };       // 地面の範囲と、ます目の大きさ
export const WATER = -0.4;                                          // 川・湖・海の水面の高さ
export const DEEP = 0.92;                                           // これより深い所へは入れない（胸まで水につかる深さ）
export const TOWN = { x0: -19, x1: 19, z0: -18, z1: 17 };
export const TOWER = { x: 2, z: -91 }, TREE = { x: -66, z: -64 }, RING = { x: 74, z: -62 }, CAPE = { x: -72, z: 10 }, LAKE = { x: 66, z: 4 }, ROCKS = { x: 54, z: -132 }, MILL = { x: -14, z: -34 }, FLOWER = { x: 23, z: -40 };
export const BRIDGE = { z: -49, x: -1.5, len: 6.3, w: 2.6 };

export const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function rng(seed) { let s = seed; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const bump = (x, z, p, h, r) => { const d = (x - p.x) ** 2 + (z - p.z) ** 2; return d > r * 7 ? 0 : h * Math.exp(-d / r); };
export const streamZ = (x) => BRIDGE.z + Math.sin((x - BRIDGE.x) * 0.13) * 4.2 * Math.min(1, Math.abs(x - BRIDGE.x) / 7) + 37 * sm(30, 66, x) + 9 * sm(-22, -60, x);
export function streamDist(x, z) { if (onIsle(x) || indoors(x)) return 99; const s = (streamZ(x + 0.5) - streamZ(x - 0.5)); return Math.abs(z - streamZ(x)) / Math.sqrt(1 + s * s); }
export const inTown = (x, z, m = 0) => x > TOWN.x0 - m && x < TOWN.x1 + m && z > TOWN.z0 - m && z < TOWN.z1 + m;
// 岸からの距離（正=陸）
export function coast(x, z) {
  if (onIsle(x)) return isleCoast(x, z);
  const u = x / 118, v = (z + 66) / 122, a = Math.atan2(v, u);
  return (1 + 0.06 * Math.sin(3 * a + 1) + 0.04 * Math.sin(5 * a + 2.2) + 0.018 * Math.sin(9 * a) - Math.hypot(u, v)) * 118;
}
const lakeD = (x, z) => Math.hypot((x - LAKE.x) / 21, (z - LAKE.z) / 16), pondD = (x, z) => Math.hypot((x + 34) / 10, (z + 118) / 8);

export function land(x, z) {
  const e = coast(x, z);
  if (e < 0) return Math.max(-4, WATER - 0.05 + 0.15 * e);
  const d = Math.max(TOWN.x0 - x, x - TOWN.x1, TOWN.z0 - z, z - TOWN.z1);
  let h = (0.12 + 0.7 * (1 + Math.sin(x * 0.11 + 1.3) * Math.cos(z * 0.085)) + 0.6 * (1 + Math.sin(x * 0.05 - z * 0.07))) * sm(1, 16, d);
  h += bump(x, z, TOWER, 5, 330) + bump(x, z, FLOWER, 2.4, 90) + bump(x, z, RING, 14, 620) + bump(x, z, TREE, 3.4, 300) + bump(x, z, CAPE, 5.5, 230) + bump(x, z, ROCKS, 7, 520);
  h += bump(x, z, { x: -46, z: -142 }, 9, 520) + bump(x, z, { x: -44, z: -16 }, 5, 260) + bump(x, z, { x: 38, z: 30 }, 4.5, 200) + bump(x, z, { x: 96, z: -100 }, 6, 330);
  h = (h * sm(6, 30, e)) - (0.45) * (1 - sm(0, 13, e));
  const s = streamDist(x, z); h = h * (0.12 + 0.88 * sm(2, 12, s)) - 0.72 * sm(3.3, 1.7, s);
  const l = lakeD(x, z); if (l < 1.7) h = h * sm(0.95, 1.7, l) - 0.95 * sm(1.05, 0.6, l) + bump(x, z, LAKE, 1.75, 11);
  const q = pondD(x, z); if (q < 1.8) h = h * sm(0.95, 1.8, q) - 0.9 * sm(1.05, 0.5, q);
  return level(x, z, h);
}
const NX = Math.round(G.w / G.c) + 1, NZ = Math.round(G.h / G.c) + 1, H = new Float32Array(NX * NZ);
for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) H[j * NX + i] = land(G.x0 + i * G.c, G.z0 + j * G.c);
export const GRID = { NX, NZ, H };
function isleGround(x, z) {
  const { NX, NZ, H } = isleGrid(), u = Math.min(NX - 1.001, Math.max(0, (x - IG.x0) / IG.c)), v = Math.min(NZ - 1.001, Math.max(0, (z - IG.z0) / IG.c)), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * NX + i;
  return a + b < 1 ? H[k] + (H[k + 1] - H[k]) * a + (H[k + NX] - H[k]) * b : H[k + NX + 1] + (H[k + NX] - H[k + NX + 1]) * (1 - a) + (H[k + 1] - H[k + NX + 1]) * (1 - b);
}
// 船着き場の桟橋。海の上を歩ける
export const PIERS = [{ x: 0, z0: 46, z1: 55 }, ISLE_PIER], DECK = 0.12;
export const onPier = (x, z) => PIERS.some((p) => Math.abs(x - p.x) < 1.15 && z > p.z0 && z < p.z1);
export const onBridge = (x, z) => Math.abs(x - BRIDGE.x) < BRIDGE.w / 2 + 0.15 && Math.abs(z - BRIDGE.z) < BRIDGE.len / 2;
// 足もとの高さ。見えている地面のます目とぴったり同じ
export function ground(x, z) {
  if (indoors(x)) return 0; if (onIsle(x)) return isleDeck(x, z, isleGround(x, z));
  const u = Math.min(NX - 1.001, Math.max(0, (x - G.x0) / G.c)), v = Math.min(NZ - 1.001, Math.max(0, (z - G.z0) / G.c)), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * NX + i;
  return a + b < 1 ? H[k] + (H[k + 1] - H[k]) * a + (H[k + NX] - H[k]) * b : H[k + NX + 1] + (H[k + NX] - H[k + NX + 1]) * (1 - a) + (H[k + 1] - H[k + NX + 1]) * (1 - b);
}
// 六灯の塔の、南の大階段。戸口の前の石だたみから、地面まで ひとつづき
export const STAIR = { x: TOWER.x, w: 2.5, top: TOWER.z + 6.6, end: TOWER.z + 13.46, door: TOWER.z + 6.05 };
const LAND_Y = ground(TOWER.x, TOWER.z) + 1.56;
export const onStair = (x, z) => Math.abs(x - STAIR.x) < STAIR.w && z > STAIR.door - 0.4 && z < STAIR.end;
export function heightAt(x, z) {
  if (onDun(x)) return dunY(x, z); if (onSea(x)) return seaY(x, z); if (onKuro(x)) return kuroY(x, z); if (onDeep(x)) return deepY(x, z); if (indoors(x)) return 0;
  const h = ground(x, z); if (onStair(x, z)) return Math.max(h, LAND_Y - Math.max(0, z - STAIR.top) * 0.551); if (onPier(x, z)) return Math.max(h, DECK); const q = deckAt(x, z); if (q !== null) return Math.max(h, q);
  return onBridge(x, z) ? Math.max(h, 0.25 + 0.42 * Math.cos((z - BRIDGE.z) / 3.1 * Math.PI / 2)) : h;
}
export const wet = (x, z) => (indoors(x) || onBridge(x, z) || onPier(x, z) ? 0 : Math.max(0, WATER - ground(x, z)));   // 水の深さ
// 深すぎる海では、浅い方へなめらかに戻す
export function shore(p) {
  if (indoors(p.x) || onPier(p.x, p.z)) return p;
  const cx = onIsle(p.x) ? 1000 : 0, cz = cx ? 0 : -66;
  for (let k = 0; k < 6; k++) {
    const over = WATER - DEEP - ground(p.x, p.z); if (over <= 0) return p;
    const gx = ground(p.x + 0.8, p.z) - ground(p.x - 0.8, p.z), gz = ground(p.x, p.z + 0.8) - ground(p.x, p.z - 0.8), g = Math.hypot(gx, gz);
    if (g < 0.02) { const d = Math.hypot(p.x - cx, p.z - cz) || 1; p.x -= (p.x - cx) / d; p.z -= (p.z - cz) / d; } else { const s = Math.min(2, over / (g / 1.6)) + 0.002; p.x += gx / g * s; p.z += gz / g * s; }
  }
  return p;
}
// 森の濃さ 0〜1
export function woods(x, z) {
  if (onIsle(x)) return isleWoods(x, z);
  const b = (cx, cz, r) => sm(r, r * 0.55, Math.hypot(x - cx, z - cz));
  return Math.max(b(-60, -80, 42), b(-22, -152, 26), b(88, -112, 28), b(34, 36, 17), b(-92, -34, 18)) * sm(14, 21, Math.hypot(x - TREE.x, z - TREE.z));
}
// 地図と案内にのせる目印
export const MARKS = [
  { id: 'town', name: 'めぐり里', x: 0, z: 0 }, { id: 'tower', name: '六灯の塔', ...TOWER }, { id: 'tree', name: '千年樹', ...TREE }, { id: 'ring', name: '見晴らしの丘', ...RING },
  { id: 'light', name: 'みさきの灯台', ...CAPE }, { id: 'lake', name: 'かがみ湖', ...LAKE }, { id: 'rocks', name: '立ち岩', ...ROCKS }, { id: 'mill', name: '風車', ...MILL }, { id: 'flower', name: '花の丘', ...FLOWER }, { id: 'port', name: '船着き場', x: 0, z: 45 },
  ...RUINS.filter((r) => !onIsle(r.x)).map(({ id, name, x, z }) => ({ id, name, x, z })), ...ISLE_MARKS,
];
export function areaName(x, z) {
  const home = homeAt(x, z); if (home) return home.name; if (onDun(x)) return dunArea(x, z); if (onSea(x)) return seaArea(x, z); if (onKuro(x)) return kuroArea(x, z); if (onYoi(x)) return yoiArea(x, z); if (onDeep(x)) return areaOf(x, z); if (onTower(x)) return `塔 ${floorAt(x, z).name}`; if (onIsle(x)) return isleName(x, z);
  const near = (p, r) => Math.hypot(x - p.x, z - p.z) < r;
  if (inTown(x, z, 0.5)) return 'めぐり里';
  if (near({ x: 0, z: 49 }, 9)) return '船着き場';
  const u = ruinNear(x, z, 14); if (u) return u.name;
  if (near(TOWER, 17)) return '六灯の塔 ふもと';
  if (near(TREE, 13)) return '千年樹'; if (near(RING, 20)) return '見晴らしの丘'; if (near(CAPE, 14)) return 'みさきの灯台'; if (near(FLOWER, 10)) return '花の丘'; if (near(ROCKS, 18)) return '立ち岩';
  if (lakeD(x, z) < 1.25) return 'かがみ湖';
  if (coast(x, z) < 11) return 'なぎさ';
  return woods(x, z) > 0.45 ? (x < 0 && z < -40 && z > -125 ? 'かざおとの森' : 'こかげの森') : 'そよぎ野';
}
export const PATHS = [
  [[0, 15], [0, 4], [0, -8], [0, -18], [0, -26], [4, -35], [2, -42], [-1.5, -47], [-1.5, -52], [1, -60], [6, -69], [4, -79], [2, -82]],
  [[4, -35], [12, -36], [19, -39]], [[1, -60], [-8, -61], [-17, -60], [-23, -63]], [[0, -24], [-5, -28], [-11, -31]],
  [[0, -1], [-6, -1.5], [-10, -2.4]], [[0, -1], [6, -1.2], [11, -1.4]], [[0, 6], [-6, 5.6], [-12, 13.2]], [[0, 6], [7, 9], [12, 11.6]],
  [[11, -1.4], [20, 1], [31, 4], [43, 2]], [[0, 15], [1, 24], [-1, 34], [0, 46]], [[-10, -2.4], [-19, 0], [-32, 4], [-46, 9], [-60, 9]],
  [[-23, -63], [-29, -78], [-25, -94], [-18, -108], [-19, -122], [-27, -130], [-38, -131], [-47, -131.5]], [[4, -80.5], [10.5, -84.5], [12, -93], [9, -106], [6, -118], [9, -130], [12, -141.5]],
];
