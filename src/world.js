// めぐり島の見た目と当たり。地形そのものは land.js
import * as THREE from 'three';
import { seasoned } from './weather.js';
import { groundDetail, plantDetail, skyDome } from './detail.js';
import { toonMaterial, addOutline, seeThrough, throughWall, heroCut, litAtNight, nightUniforms } from './toon.js';

import { onYoi } from './yoi.js';
import { onKuro } from './kuro.js';
import { onDun } from './dun.js';
import { landAt, onSea, resolve as seaResolve } from './sea.js';
import { indoors, onHome, resolve as inHome } from './homes.js';
import { onTower } from './tower.js';
import { HOLE, onDeep } from './deep.js';
import { RUINS, ruinNear } from './ruins.js';
import { paintIsland } from './mapart.js';
import { inLair, inFront } from './lair.js';
import { G, GRID, WATER, TOWN, TOWER, TREE, RING, CAPE, LAKE, ROCKS, MILL, FLOWER, BRIDGE, PATHS, sm, rng, streamZ, streamDist, inTown, coast, woods, ground, heightAt, shore, STAIR } from './land.js';
import { PIERS, DECK } from './land.js';
import { onIsle } from './isle.js';
import { resolve as inCanal } from './goshiki.js';
import { clearOf } from './townview.js';
import { Scatter } from './scatter.js';
export { heightAt, areaName, wet, inTown } from './land.js';

export const smooth = (paths) => paths.map((p) => new THREE.CatmullRomCurve3(p.map(([x, z]) => new THREE.Vector3(x, 0, z))).getSpacedPoints(70));
const curves = smooth(PATHS);
function pathDist(x, z) { let d = 1e9; for (const c of curves) for (const p of c) d = Math.min(d, (p.x - x) ** 2 + (p.z - z) ** 2); return Math.sqrt(d); }

// ---- 地面の絵。島ぜんぶを1枚に、草のすじは細かい絵のくり返しで足す
// 0.5mごとに調べた「何の場所か」。地面の絵と地図の両方で使う
export function survey(step, paint, G_ = G) {
  const G = G_, w = Math.round(G.w / step), h = Math.round(G.h / step), c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'), im = g.createImageData(w, h), d = im.data;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = G.x0 + (i + 0.5) * step, z = G.z0 + (j + 0.5) * step, k = (j * w + i) * 4; const q = paint(x, z, ground(x, z)); d[k] = q[0]; d[k + 1] = q[1]; d[k + 2] = q[2]; d[k + 3] = q[3] ?? 255; }
  g.putImageData(im, 0, 0); return c;
}
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export function blots(g, r, w, h, k, n, col, a, b) {
  g.fillStyle = col;
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h, s = (a + r() * b) * k; g.beginPath();
    for (let j = 0; j <= 14; j++) { const t = j / 14 * Math.PI * 2, q = s * (0.8 + 0.2 * Math.sin(t * 3 + i)); g.lineTo(x + Math.cos(t) * q * 1.5, y + Math.sin(t) * q); }
    g.fill();
  }
}
export function roads(g, r, X, Z, k, list, edge = '#58b04a') {
  const road = (w, col) => { g.strokeStyle = col; g.lineWidth = w * k; g.lineJoin = g.lineCap = 'round'; for (const q of list) { g.beginPath(); q.forEach((p, i) => g.lineTo(X(p.x) + Math.sin(i * 1.7) * 0.15 * k, Z(p.z))); g.stroke(); } };
  road(2.75, edge); road(2.5, '#c99a5e'); road(2.2, '#e6c487'); road(1.2, '#f0d5a0');
  for (let i = 0; i < list.length * 130; i++) {                 // 小石
    const q = list[Math.floor(r() * list.length)], p = q[Math.floor(r() * q.length)]; g.fillStyle = r() < 0.5 ? '#cfa66c' : '#fbe7bd';
    g.beginPath(); g.ellipse(X(p.x + (r() - 0.5) * 1.9), Z(p.z + (r() - 0.5) * 1.9), (0.1 + r() * 0.15) * k, (0.08 + r() * 0.1) * k, 0, 0, 7); g.fill();
  }
}
export function flowers(g, r, X, Z, k, x, z, R, n) {
  for (let i = 0; i < n; i++) {
    const a = r() * 6.28, d = Math.sqrt(r()) * R, px = X(x + Math.cos(a) * d), pz = Z(z + Math.sin(a) * d * 0.8), s = k / 20; g.fillStyle = ['#ff8a74', '#fff6e2', '#ffd85c', '#d6a6f4'][i % 4];
    for (let j = 0; j < 5; j++) { g.beginPath(); g.arc(px + Math.cos(j * 1.257) * 3.4 * s, pz + Math.sin(j * 1.257) * 3.4 * s, 3 * s, 0, 7); g.fill(); }
    g.fillStyle = '#f0a93c'; g.beginPath(); g.arc(px, pz, 2 * s, 0, 7); g.fill();
  }
}
// 花ばたけの しるし。草の色に青みを足しておくと、材質（detail.js）が そこに花を咲かせる
function meadow(g, r, X, Z, k, x, z, R, n) {
  for (let i = 0; i < 34; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * R * 0.85, s = R * (0.22 + r() * 0.2) * k, wx = x + Math.cos(a) * d, wz = z + Math.sin(a) * d * 0.8, px = X(wx), pz = Z(wz); if (coast(wx, wz) < 15 + s / k || ground(wx, wz) < 0.3) continue; const q = g.createRadialGradient(px, pz, 0, px, pz, s), t = Math.min(0.9, 0.42 + n / 700); q.addColorStop(0, `rgba(118,212,206,${t})`); q.addColorStop(1, 'rgba(118,212,206,0)'); g.fillStyle = q; g.fillRect(px - s, pz - s, s * 2, s * 2); }
}
function paintGround() {
  const k = 9, c = document.createElement('canvas'); c.width = G.w * k; c.height = G.h * k;
  const g = c.getContext('2d'), r = rng(11), X = (x) => (x - G.x0) * k, Z = (z) => (z - G.z0) * k;
  g.fillStyle = '#78d457'; g.fillRect(0, 0, c.width, c.height);
  const B = (...a) => blots(g, r, c.width, c.height, k, ...a);
  B(520, '#6cc94e', 1.4, 4.4); B(480, '#8ae062', 1.2, 3.8); B(260, '#9be86c', 0.6, 1.6);
  // 森の下草は濃く、丘の上は明るく、水ぎわは砂
  g.imageSmoothingEnabled = true;
  g.drawImage(survey(0.8, (x, z, h) => { const w = woods(x, z); return w > 0.02 ? [44, 150, 74, w * 120] : h > 4 ? [226, 236, 120, Math.min(95, (h - 4) * 13)] : [0, 0, 0, 0]; }), 0, 0, c.width, c.height);
  g.drawImage(survey(0.5, (x, z, h) => { if (inTown(x, z, 3)) return [0, 0, 0, 0]; const e = coast(x, z), beach = e < 14 ? 0.32 : 0.06, t = sm(beach, beach - 0.22, h); return [...(h < WATER ? mix([224, 205, 142], [120, 170, 176], sm(0, 1.2, WATER - h)) : [240, 221, 164]), t * 255]; }), 0, 0, c.width, c.height);
  roads(g, r, X, Z, k, curves);
  for (const f of [[23, -40, 9, 420], [-13, -40, 6, 120], [12, -57, 6, 110], [-9, -78, 7, 120], [10, -25, 5, 70], [16, -72, 6, 90], [70, -40, 9, 260], [80, -80, 9, 220], [-44, -18, 9, 260], [-30, 24, 8, 180], [38, 18, 8, 160], [30, -108, 10, 260], [-10, -118, 9, 200], [-88, -8, 7, 120], [4, 34, 9, 200], [-52, -128, 9, 220]]) meadow(g, r, X, Z, k, ...f);
  return c;
}
// 里の土と石だたみは近くで見るので、別の細かい絵を重ねる
const T0 = { x0: -23.2, z0: -21.6, w: 46.4, h: 43.2 };
function paintTown() {
  const k = 24, c = document.createElement('canvas'); c.width = Math.round(T0.w * k); c.height = Math.round(T0.h * k);
  const g = c.getContext('2d'), r = rng(12), X = (x) => (x - T0.x0) * k, Z = (z) => (z - T0.z0) * k;
  const wob = (x, y, w, h, col, n = 60, a = 7) => {
    g.fillStyle = col; g.beginPath();
    for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2, e = (v) => Math.sign(v) * Math.abs(v) ** 0.45, j = Math.sin(i * 2.7) * a + Math.sin(i * 1.3) * a; g.lineTo(x + e(Math.cos(t)) * (w + j), y + e(Math.sin(t)) * (h + j)); }
    g.fill();
  };
  wob(X(0), Z(-0.5), 17.6 * k, 16.6 * k, '#a9dc77'); wob(X(0), Z(-0.5), 17 * k, 16 * k, '#bfe58a');
  g.save(); g.clip(); blots(g, r, c.width, c.height, k, 420, '#aedb76', 0.5, 1.3); blots(g, r, c.width, c.height, k, 300, '#cdf09a', 0.3, 0.9); g.restore();
  g.save(); g.beginPath(); g.rect(X(-21), Z(-20.5), 42 * k, 40 * k); g.clip(); roads(g, r, X, Z, k, curves); g.restore();
  // 広場の石だたみ（輪の形）
  const cx = X(0), cy = Z(0);
  g.fillStyle = '#8f88a8'; g.beginPath(); g.arc(cx, cy, 5.4 * k, 0, 7); g.fill();
  for (let ring = 0; ring < 6; ring++) {
    const r0 = (0.2 + ring * 0.86) * k, r1 = r0 + 0.78 * k, n = 6 + ring * 6;
    for (let i = 0; i < n; i++) {
      const a = (i + (ring % 2) / 2) / n * Math.PI * 2, b = a + Math.PI * 2 / n - 0.06 * k / Math.max(r0, 10);
      g.fillStyle = ring === 4 ? '#f0c98a' : ['#e6e0ee', '#d8d1e4', '#efeaf4'][(i * 7 + ring) % 3];
      g.beginPath(); g.arc(cx, cy, r1, a, b); g.arc(cx, cy, r0, b, a, true); g.fill();
    }
  }
  flowers(g, r, X, Z, k, -14, 13, 4, 30); flowers(g, r, X, Z, k, 14, 4, 3, 24);
  return c;
}
// 地図の絵。描き方は mapart.js、ここでは島の中身だけを渡す
export const paintMap = () => paintIsland({
  G, coast, ground, water: WATER, stream: streamDist, curves, tint: (x, z) => { const w = woods(x, z); return mix([164, 222, 104], [96, 184, 88], sm(0.1, 0.6, w)); },
  keep: [{ x: 0, z: -1, r: 25 }, { x: TREE.x, z: TREE.z, r: 9 }, { ...TOWER, r: 11 }, { ...MILL, r: 6 }, { ...CAPE, r: 8 }, { ...RING, r: 8 }, { ...ROCKS, r: 10 }, { ...HOLE, r: 7 }, { x: 18, z: -61, r: 15 }, { ...LAKE, r: 22 }, ...RUINS.filter((q) => q.x < 500).map((q) => ({ x: q.x, z: q.z, r: 13 }))],
  wood: (x, z, t) => { const w = woods(x, z); return w > 0.4 ? (x < 0 && z < -40 && z > -125 ? (t < 0.45 ? 'pine' : 'deep') : z < -125 ? (t < 0.75 ? 'pine' : 'deep') : t < 0.6 ? 'round' : 'deep') : t < 0.035 ? 'round' : null; },
  extra(g, X, Z, k, r) {
    flowers(g, r, X, Z, k * 1.5, FLOWER.x, FLOWER.z, 9, 90); flowers(g, r, X, Z, k * 1.3, -44, -18, 8, 26); flowers(g, r, X, Z, k * 1.3, 70, -40, 8, 26);
    // 里: 石がきに囲まれた土の広場と、輪の石だたみ
    g.fillStyle = '#edcb92'; g.strokeStyle = '#6d5a72'; g.lineWidth = 1.5 * k; g.beginPath(); g.roundRect(X(TOWN.x0), Z(TOWN.z0), 38 * k, 35 * k, 5 * k); g.fill(); g.stroke(); g.setLineDash([1.7 * k, 0.7 * k]); g.lineCap = 'butt'; g.strokeStyle = '#d5cde0'; g.lineWidth = 0.8 * k; g.stroke(); g.setLineDash([]); g.lineCap = 'round';
    for (const [x, z, w, h] of [[-14, 3, 7, 5], [14, 13, 5, 3], [-2, 12.5, 4, 2.4], [15, -13, 3, 3], [-15, -13, 3, 3]]) { g.fillStyle = '#9ed46a'; g.beginPath(); g.ellipse(X(x), Z(z), w * k * 0.7, h * k * 0.7, 0, 0, 7); g.fill(); }
    for (const q of curves.filter((c) => c.some((p) => inTown(p.x, p.z)))) { g.strokeStyle = '#fbe9bf'; g.lineWidth = 2.4 * k; g.beginPath(); q.filter((p) => inTown(p.x, p.z, 1.6)).forEach((p) => g.lineTo(X(p.x), Z(p.z))); g.stroke(); }
    for (const [q, c] of [[6.2, '#b9b2cc'], [5.8, '#ece7f2'], [4.6, '#f2c46c'], [3.6, '#ece7f2'], [2.5, '#c9c2da']]) { g.fillStyle = c; g.beginPath(); g.arc(X(0), Z(0), q * k, 0, 7); g.fill(); }
    // 太鼓橋
    g.lineCap = 'butt'; for (const [w, c] of [[5.6, '#5a2f1c'], [4.4, '#d9533a']]) { g.strokeStyle = c; g.lineWidth = w * k; g.beginPath(); g.moveTo(X(BRIDGE.x), Z(BRIDGE.z - 4)); g.lineTo(X(BRIDGE.x), Z(BRIDGE.z + 4)); g.stroke(); } g.strokeStyle = '#f0c48a'; g.lineWidth = 3 * k; g.beginPath(); g.moveTo(X(BRIDGE.x), Z(BRIDGE.z - 4)); g.lineTo(X(BRIDGE.x), Z(BRIDGE.z + 4)); g.stroke(); g.strokeStyle = '#a5663a'; g.lineWidth = 0.3 * k; for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(X(BRIDGE.x - 1.5), Z(BRIDGE.z + i)); g.lineTo(X(BRIDGE.x + 1.5), Z(BRIDGE.z + i)); g.stroke(); } g.lineCap = 'round';
    // 遺跡の石だたみと、船着き場の桟橋
    for (const q of RUINS) if (q.x < 500) { g.fillStyle = '#7d768f'; g.beginPath(); g.arc(X(q.x), Z(q.z), 9.4 * k, 0, 7); g.fill(); g.fillStyle = '#d8d2e2'; g.beginPath(); g.arc(X(q.x), Z(q.z), 8.6 * k, 0, 7); g.fill(); g.strokeStyle = '#a79fba'; g.lineWidth = 0.5 * k; for (const v of [6.4, 4.2, 2]) { g.beginPath(); g.arc(X(q.x), Z(q.z), v * k, 0, 7); g.stroke(); } }
    const d = PIERS[0]; g.fillStyle = '#6b4226'; g.fillRect(X(d.x - 1.7), Z(d.z0), 3.4 * k, (d.z1 - d.z0) * k); g.fillStyle = '#c98a4a'; g.fillRect(X(d.x - 1.2), Z(d.z0), 2.4 * k, (d.z1 - d.z0 - 0.4) * k);
  },
});

export class World {
  constructor(scene, assets) {
    this.scene = scene; this.a = assets; this.t = 0;
    this.boxes = [];                                           // 四角い障害物 {x,z,w,d,h}
    this.zones = []; this.rounds = [];                                          // 丸い障害物 {x,z,r}
    this.mat = seasoned(plantDetail(litAtNight(toonMaterial({ vertexColors: true })), 0.55, false), 'lit'); this.hills = []; this.leaf = seeThrough(seasoned(plantDetail(toonMaterial({ vertexColors: true, gloss: 0.22 })), 'leaf0')); this.sets = []; this.at = null;
    const t0 = performance.now(); this.map = paintMap(); this.mapMs = performance.now() - t0;
    this.ground();
    this.town();
    this.field();
  }

  ground() {
    const { NX, NZ } = GRID, ch = 28;
    const tex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
    const mat = this.grassy(tex(paintGround()), G);
    this.tex = tex;
    const patch = this.relief(G, GRID);
    for (let j = 0; j < NZ - 1; j += ch) for (let i = 0; i < NX - 1; i += ch) patch(i, Math.min(NX - 1, i + ch), j, Math.min(NZ - 1, j + ch), mat, (x, z) => [(x - G.x0) / G.w, 1 - (z - G.z0) / G.h]);
    const C = (x, o) => Math.round((x - o) / G.c), tm = seasoned(groundDetail(toonMaterial({ map: tex(paintTown()), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })), 'town');
    patch(C(T0.x0, G.x0), C(T0.x0 + T0.w, G.x0), C(T0.z0, G.z0), C(T0.z0 + T0.h, G.z0), tm, (x, z) => [(x - T0.x0) / T0.w, 1 - (z - T0.z0) / T0.h], 0.012);
    this.sea(G, GRID, [-420, 420, -486, 420]);
    // 主人公が水に入ると広がる輪
    this.rip = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf2fdff, transparent: true, depthWrite: false })); m.renderOrder = 2; m.visible = false; this.scene.add(m); return m; });
    // 海の向こうの島かげ
    const hill = new THREE.SphereGeometry(1, 24, 12, 0, 6.3, 0, 1.6);
    for (const [x, z, s, h, col] of [[-150, -330, 70, 30, 0x86c6c4], [10, -370, 90, 40, 0x86c6c4], [170, -320, 70, 28, 0x7cc2b8], [300, -160, 60, 26, 0x86c6c4], [290, 60, 70, 30, 0x7cc2b8], [120, 230, 70, 26, 0x86c6c4], [-120, 240, 80, 32, 0x7cc2b8], [-300, 40, 70, 28, 0x86c6c4], [-310, -160, 60, 24, 0x7cc2b8]]) {
      const m = new THREE.Mesh(hill, new THREE.MeshBasicMaterial({ color: col, fog: false })); m.position.set(x, -2, z); m.scale.set(s, h, s * 0.6); this.scene.add(m); this.hills.push([m.material, new THREE.Color(col)]);
    }
  }

  // 近くで見た草・土・岩を重ねる地面の材質
  grassy(map, G) { return seasoned(groundDetail(toonMaterial({ map }), G.x0 < 500), `ground-${G.w}`); }
  // 起伏のある地面を、ます目の一部ぶん作る
  relief(G, { NX, H, NZ }) {
    const normal = (i, j) => { const a = Math.max(0, i - 1), b = Math.min(NX - 1, i + 1), c = Math.max(0, j - 1), d = Math.min(NZ - 1, j + 1), x = (H[j * NX + a] - H[j * NX + b]) / ((b - a) * G.c), z = (H[c * NX + i] - H[d * NX + i]) / ((d - c) * G.c), l = Math.hypot(x, 1, z); return [x / l, 1 / l, z / l]; };
    return (i0, i1, j0, j1, m, uvf, lift = 0) => {
      const v = [], n = [], uv = [], ix = [], w = i1 - i0 + 1;
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = G.x0 + i * G.c, z = G.z0 + j * G.c; v.push(x, H[j * NX + i] + lift, z); n.push(...normal(i, j)); uv.push(...uvf(x, z)); if (i < i1 && j < j1) { const k = (j - j0) * w + i - i0; ix.push(k, k + w, k + 1, k + 1, k + w, k + w + 1); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
      const o = new THREE.Mesh(g, m); o.receiveShadow = true; this.scene.add(o); return o;
    };
  }
  sea(G, { NX, NZ, H }, far) {
    // 水面: 深さで色が変わり、岸に泡が立つ。川も湖も海も同じ高さ
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); g.lineCap = 'round'; g.lineWidth = 6; const r = rng(4);
    for (let i = 0; i < 15; i++) { const x = r() * 256, y = r() * 256, w = 18 + r() * 36; g.strokeStyle = r() < 0.5 ? '#fff' : '#999'; for (const o of [0, -256]) { g.beginPath(); g.moveTo(x + o, y); g.lineTo(x + o + w, y); g.stroke(); } }
    const wt = new THREE.CanvasTexture(c); wt.wrapS = wt.wrapT = THREE.RepeatWrapping; this.water ??= { uT: { value: 0 }, uW: { value: wt }, uTint: { value: new THREE.Color(1, 1, 1) } };
    const wm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false });
    wm.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.water);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aD; varying float vD; varying vec2 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvD = aD; vP = position.xz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vD; varying vec2 vP; uniform float uT; uniform sampler2D uW; uniform vec3 uTint;').replace('#include <map_fragment>', `
        float st = texture2D(uW, vP / vec2(11.0, 8.0) + vec2(uT * 0.05, 0.0)).r * 0.5 + texture2D(uW, vP / vec2(17.0, 13.0) + vec2(-uT * 0.03, 0.37)).r * 0.4;
        vec3 wc = mix(vec3(0.08, 0.58, 0.82), vec3(0.03, 0.25, 0.62), smoothstep(0.15, 2.4, vD)) + st * 0.20;
        float vy = normalize(cameraPosition - vec3(vP.x, 0.0, vP.y)).y, fr = pow(1.0 - vy, 3.0); wc = mix(wc, vec3(0.34, 0.70, 0.95), fr * 0.30); wc += vec3(1.0, 0.98, 0.88) * smoothstep(0.62, 0.74, st) * (0.16 + 0.3 * fr);
        float fm = 1.0 - smoothstep(0.045, 0.075, vD + 0.028 * sin(uT * 1.6 + (vP.x + vP.y) * 0.8));
        diffuseColor = vec4(mix(wc, vec3(0.93, 0.99, 1.0), fm), mix(0.66, 0.97, smoothstep(0.1, 1.6, vD)) + fm * 0.3); { float tl = dot(uTint, vec3(0.3, 0.6, 0.1)), dy = smoothstep(0.05, 0.4, uTint.r - uTint.b); diffuseColor.rgb = diffuseColor.rgb * mix(uTint, vec3(tl * 0.80, tl * 0.92, tl * 1.12), dy * 0.75) + vec3(1.0, 0.46, 0.20) * dy * (smoothstep(0.30, 0.72, st) * 0.34 + fr * 0.30); }`);
    };
    const v = [], a = [], ix = [], id = new Map(), at = (i, j) => { const k = j * NX + i; if (!id.has(k)) { id.set(k, a.length); v.push(G.x0 + i * G.c, WATER, G.z0 + j * G.c); a.push(WATER - H[k]); } return id.get(k); };
    for (let j = 0; j < NZ - 1; j++) for (let i = 0; i < NX - 1; i++) { const k = j * NX + i; if (Math.min(H[k], H[k + 1], H[k + NX], H[k + NX + 1]) < WATER) { const p = at(i, j), q = at(i + 1, j), s = at(i, j + 1), t = at(i + 1, j + 1); ix.push(p, s, q, q, s, t); } }
    const quad = (x0, x1, z0, z1) => { const b = a.length; for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) { v.push(x, WATER, z); a.push(3.6); } ix.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); };
    const X1 = G.x0 + (NX - 1) * G.c, Z1 = G.z0 + (NZ - 1) * G.c, [fx0, fx1, fz0, fz1] = far; quad(fx0, fx1, fz0, G.z0); quad(fx0, fx1, Z1, fz1); quad(fx0, G.x0, G.z0, Z1); quad(X1, fx1, G.z0, Z1);
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); wg.setAttribute('aD', new THREE.Float32BufferAttribute(a, 1)); wg.setIndex(ix);
    const wo = new THREE.Mesh(wg, wm); wo.renderOrder = 1; this.scene.add(wo);
  }

  // 同じ部品はまとめて描く（遠近の細かさは scatter.js）
  put(name, list, { line = 2, shadow = true, solid, far = 90, lods } = {}) {
    if (!this.a[name] || !list.length) { if (solid) list.forEach(solid); return; }
    for (const o of list) { o.y ??= ground(o.x, o.z); if (solid) solid(o); }
    this.sets.push(new Scatter(this.scene, this.leaf, list, lods || [{ geo: this.a[name], far: Math.min(far, 26), line, shadow }, ...(far > 26 ? [{ geo: this.a[name], far }] : [])]));
  }
  one(name, x, z, { r = 0, y, line = 2.2, box, round, s = 1 } = {}) {
    const geo = this.a[name];
    if (box) this.boxes.push({ x: x + (box[4] || 0), z: z + (box[3] || 0), w: box[0], d: box[1], h: box[2] });
    if (round) this.rounds.push({ x, z, r: round });
    if (!geo) {                                                // 部品が読めなくても、場所と当たりは残す
      const b = box || [round * 2 || 1, round * 2 || 1, 2];
      const f = new THREE.Mesh(new THREE.BoxGeometry(b[0], b[2], b[1]), toonMaterial({ color: 0xd9c6a0 }));
      f.position.set(x, ground(x, z) + b[2] / 2, z); this.scene.add(f); return f;
    }
    const m = new THREE.Mesh(geo, this.wall ??= throughWall(this.mat));
    m.position.set(x, y ?? ground(x, z), z); m.rotation.y = r; m.scale.setScalar(s);
    m.castShadow = m.receiveShadow = true;
    const c = geo.attributes.color, l = addOutline(m, line, (i) => c.getW(i)); if (l?.material) l.material = (this.wallLine ??= {})[line] ??= throughWall(l.material, true);
    this.scene.add(m);
    return m;
  }

  // 塔の戸口: 入れるときは とびらがひらき、光がこぼれて、矢印がはずむ
  sign() {
    const y = ground(TOWER.x, TOWER.z) + 1.56, c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fffbe0'); q.addColorStop(0.4, '#ffcf5a88'); q.addColorStop(1, '#ff9a2000'); g.fillStyle = q; g.fillRect(0, 0, 64, 64);
    const o = this.gateSign = new THREE.Group(), map = new THREE.CanvasTexture(c), lit = (k) => ({ map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: k }); map.colorSpace = THREE.SRGBColorSpace;
    const halo = new THREE.Sprite(new THREE.SpriteMaterial(lit(0.75))); halo.position.set(0, 1.5, -0.5); halo.scale.set(5.4, 5.8, 1); const pool = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial(lit(0.7))); pool.position.set(0, 0.05, 0.9);
    const a = new THREE.Shape(); a.moveTo(0, -0.62); a.lineTo(0.62, 0.06); a.lineTo(0.25, 0.06); a.lineTo(0.25, 0.62); a.lineTo(-0.25, 0.62); a.lineTo(-0.25, 0.06); a.lineTo(-0.62, 0.06); a.closePath();
    const back = new THREE.Mesh(new THREE.ShapeGeometry(a), new THREE.MeshBasicMaterial({ color: 0x3a1420, fog: false })), face = new THREE.Mesh(new THREE.ShapeGeometry(a), new THREE.MeshBasicMaterial({ color: 0xffd23a, fog: false })); back.scale.set(1.22, 1.2, 1); face.position.z = 0.02;
    this.arrow = new THREE.Group(); this.arrow.add(back, face); this.arrow.position.set(0, 5.9, 1.4); this.arrow.scale.setScalar(1.25); o.add(halo, pool, this.arrow); o.position.set(TOWER.x, y, STAIR.door); this.scene.add(o); this.doorway(false);
  }

  doorway(open) { this.doors?.forEach((d, i) => { if (d) d.visible = !!i === !!open; }); if (this.gateSign) this.gateSign.visible = !!open; }

  scatter(list, lods) { this.sets.push(new Scatter(this.scene, this.leaf, list, lods.filter((l) => l.geo))); }
  // 桟橋と、わきにつないだ渡し舟
  dock(p) {
    const z = (p.z0 + p.z1) / 2, m = this.one('pier', p.x, z, { y: DECK, line: 1.8 }); m.name = 'pier';
    const b = this.one('boat', p.x + 2.35, p.z1 - 2.6, { y: WATER - 0.22, r: Math.PI, line: 2.2 }); if (b) this.boats.push(b);
  }

  town() {
    this.one('inn', -10.5, -6.6, { box: [5.6, 4.2, 6.4] });
    this.one('shop', 10.8, -6, { box: [4.8, 4.6, 4.6, 0.4] });
    this.one('hall', -11.5, 9, { round: 2.75 });
    this.one('house_a', 12, 7, { box: [3.8, 3.4, 4.2] });
    this.one('house_b', -6, -13.6, { box: [3.4, 3.8, 4.4] });
    this.one('house_a', 7.2, -13.6, { box: [3.8, 3.4, 4.2] });
    this.one('keysmith', 14.2, -13.2, { box: [4, 3.6, 4.4] });
    this.one('house_b', -14.2, -13.2, { box: [3.4, 3.8, 4.4] });
    this.dress();
    this.wheel = this.one('wheel', 0, 0, { round: 1.95 });
    this.one('well', 6.2, 4.6, { round: 1.05 });
    this.gate = this.one('gate', 0, TOWN.z0, {});
    this.gate.material = this.mat.clone();
    this.rounds.push({ x: -2.4, z: TOWN.z0, r: 0.75 }, { x: 2.4, z: TOWN.z0, r: 0.75 });
    // 石垣は里の四すみと門のわきだけ。どの向きからも出入りできる
    const walls = [];
    for (const x of [-16.9, -12.9, -5, 5, 12.9, 16.9]) walls.push({ x, z: TOWN.z0 }); for (const x of [-16.9, 16.9]) walls.push({ x, z: TOWN.z1 });
    for (const s of [-1, 1]) for (const z of [-16, 15]) walls.push({ x: s * TOWN.x1, z, r: Math.PI / 2 });
    this.put('wall', walls, { solid: (o) => this.boxes.push(o.r ? { x: o.x, z: o.z, w: 0.8, d: 4.1, h: 1 } : { x: o.x, z: o.z, w: 4.1, d: 0.8, h: 1 }) });
    this.put('lantern', [[-3.6, 6.6], [3.6, -5.4], [-3.4, -8.4], [3.2, 11], [-2.4, -21.5], [2.6, -52.8, 0.1], [-4.4, -45.2], [21, -1.4], [31, 2.2], [42, 0.4], [-20, -2], [-33, 2], [-47, 7], [-60, 7]].map(([x, z]) => ({ x, z, r: x > 0 ? Math.PI : 0 })), { solid: (o) => this.rounds.push({ x: o.x, z: o.z, r: 0.22 }) });
    this.put('barrel', [[-14.2, -3.6], [-14.9, -4.2], [14.3, -3.6], [9.4, 6.2], [4.4, -12.6]].map(([x, z]) => ({ x, z })), { solid: (o) => this.rounds.push({ x: o.x, z: o.z, r: 0.38 }) });
    this.put('sign', [[2.6, -21.6, 0], [6.4, -33.4, 0], [-1.6, -58, Math.PI], [21.4, 3.2, 0], [-21.4, 2, 0], [2.8, 19.6, 0]].map(([x, z, r]) => ({ x, z, r })), { solid: (o) => this.rounds.push({ x: o.x, z: o.z, r: 0.22 }) });
  }

  // 里のにぎわい: 屋台・旗かざり・花だん・長いす・庭木
  dress() {
    this.one('stall_apple', 5.4, -8.7, { box: [2.7, 1.3, 1.9] }); this.one('stall_flower', -6.1, -8.8, { box: [2.5, 1.3, 1.9] }); this.rounds.push({ x: -7.72, z: -8.25, r: 0.3 }, { x: -4.48, z: -8.25, r: 0.3 });
    this.one('laundry', -15.2, 3.6, { r: 1.2, box: [1.4, 3, 1.6] }); this.one('cart', 15.4, 2.6, { r: 2.7, box: [2, 1.4, 1] }); this.one('board', 3.9, 9.6, { r: -0.5, box: [1.5, 0.7, 1.6] });
    const R0 = 8.2, at = (k) => [Math.sin((k + 0.5) * Math.PI / 4) * R0, Math.cos((k + 0.5) * Math.PI / 4) * R0], poles = [], flags = [];      // 広場をかこむ8本の柱と、柱から柱への旗
    for (let k = 0; k < 8; k++) { const [x, z] = at(k), [u, v] = at(k + 1); poles.push({ x, z, r: (k + 0.5) * Math.PI / 4 + Math.PI }); if (k !== 3 && k !== 7) flags.push({ x: (x + u) / 2, z: (z + v) / 2, r: (k + 1) * Math.PI / 4 }); }
    this.put('mast', poles, { far: 60, solid: (o) => this.rounds.push({ x: o.x, z: o.z, r: 0.2 }) }); this.put('bunting', flags, { far: 60, line: 1.4 });
    this.put('bench', [[-5.7, 9.4, 2.5], [6.4, 9.1, -2.6], [-9.4, 1.6, 1.6]].map(([x, z, r]) => ({ x, z, r })), { solid: (o) => this.rounds.push({ x: o.x, z: o.z, r: 0.6 }) });
    this.put('flowerbed', [[-13.0, -3.0, 0], [13.4, -3.3, 0], [-9.6, 11.6, 0.6], [14.4, 9.4, 1.57], [-3.4, -14.4, 1.57], [3.6, -14.4, 1.57], [-3.2, 14.6, 0], [3.2, 14.6, 0], [10.9, -11.0, 0], [-10.9, -11.2, 0]].map(([x, z, r]) => ({ x, z, r })), { solid: (o) => (o.r === 0.6 ? this.rounds.push({ x: o.x, z: o.z, r: 0.8 }) : this.boxes.push({ x: o.x, z: o.z, w: o.r ? 0.9 : 2.3, d: o.r ? 2.3 : 0.9, h: 0.4 })) });
    this.put('tree', [[-16.4, -8.6, 0.95], [16.6, -8.2, 1], [-16.2, 13.2, 1.1], [16.2, 13.6, 1.05], [-7.4, 14.2, 0.9], [7.6, 14.4, 0.95], [16.4, 6.4, 0.85], [-16.6, -1.8, 0.8]].map(([x, z, s], i) => ({ x, z, s, r: i * 1.7 })), { solid: (o) => this.rounds.push({ x: o.x, z: o.z, r: 0.42 }) });
    this.put('bush', [[-10.2, -13.6], [10.6, -13.8], [-14.4, 7.6], [14.8, 11.4], [-7.6, 12.6], [9.4, 12.8], [-15.8, -5.6]].map(([x, z], i) => ({ x, z, s: 1.1, r: i })), { solid: (o) => this.rounds.push({ x: o.x, z: o.z, r: 0.5 }) });
  }

  field() {
    this.one('tower', TOWER.x, TOWER.z, { line: 2.2, s: 2 }); this.rounds.push({ x: TOWER.x, z: TOWER.z, r: 7.1, tower: true });
    this.doors = ['tower_shut', 'tower_open'].map((k) => this.one(k, TOWER.x, TOWER.z, { line: 1.8, s: 2 })); this.sign();
    for (const s of [-1, 1]) for (let z = STAIR.top - 0.3; z < STAIR.end + 0.2; z += 0.5) this.rounds.push({ x: STAIR.x + s * 2.74, z, r: 0.26 });
    this.one('bridge', BRIDGE.x, BRIDGE.z, { y: 0.05 });
    for (const s of [-1, 1]) for (let z = -2.9; z <= 2.95; z += 0.45) this.rounds.push({ x: BRIDGE.x + s * 1.5, z: BRIDGE.z + z, r: 0.16 });
    const ms = 1.35; this.one('windmill', MILL.x, MILL.z, { round: 2.6, s: ms });
    this.sails = this.one('sails', MILL.x, MILL.z + 1.95 * ms, { y: ground(MILL.x, MILL.z) + 4.0 * ms, s: ms });
    // 遠くから見える目印
    this.one('bigtree', TREE.x, TREE.z, { round: 2.5, line: 2.4 });
    this.one('ringstone', RING.x, RING.z, { line: 2.4, r: -0.9 });
    for (const k of [-1, 1]) this.rounds.push({ x: RING.x + Math.cos(-0.9) * 2.7 * k, z: RING.z - Math.sin(-0.9) * 2.7 * k, r: 1.0 });
    this.one('lighthouse', CAPE.x, CAPE.z, { round: 2.9, line: 2.4, r: 0.9 });
    this.one('lantern', LAKE.x, LAKE.z, { round: 0.9, s: 3.2, line: 2.4 });
    this.orbs = {}; this.boats = [];
    this.dock(PIERS[0]);
    for (const [x, z, s, q] of [[0, 0, 3.4, 0], [6.5, 3, 2.3, 1.4], [-6, 3.6, 2.5, 2.6], [2.5, -6.5, 2.1, 4], [-5, -5, 1.7, 5]]) this.one('boulder', ROCKS.x + x, ROCKS.z + z, { round: 1.12 * s, s, r: q, line: 2.4 });
    const r = rng(5), T = [[], []], bushes = [], rocks = [], fr = [], fw = [], gr = [], cells = new Map();
    this.hole = new THREE.Group(); this.hole.position.set(HOLE.x, ground(HOLE.x, HOLE.z), HOLE.z); this.hole.visible = false; this.scene.add(this.hole); { const m = this.one('dp_mouth', HOLE.x, HOLE.z); for (const [x, z, q] of [[0, -1.1, 1.7], [-2.0, 0.4, 1], [2.0, 0.4, 1]]) this.rounds.push({ x: HOLE.x + x, z: HOLE.z + z, r: q }); this.hole.add(m); m.position.set(0, 0, 0); if (this.a.glow_mouth) { this.holeGlow = new THREE.Mesh(this.a.glow_mouth, new THREE.MeshBasicMaterial({ color: 0xffc83a })); this.hole.add(this.holeGlow); } }   // 立ち岩の、金のひび
    const spots = [[{ x: 18, z: -61 }, 16], [{ x: 18, z: -43 }, 10], [{ ...HOLE, z: HOLE.z + 4 }, 11], [TOWER, 11], [MILL, 6], [FLOWER, 7.5], [{ x: -24, z: -63 }, 4.8], [{ x: 0, z: 47 }, 6], [RING, 9], [TREE, 8], [CAPE, 7], [ROCKS, 13], ...RUINS.map((q) => [q, 13.5])];
    const free = (x, z, m) => ground(x, z) > 0.02 && coast(x, z) > 9 && streamDist(x, z) > 3.8 && spots.every(([p, d]) => Math.hypot(x - p.x, z - p.z) > d) && pathDist(x, z) > m;
    const key = (x, z) => Math.floor(x / 5) * 1000 + Math.floor(z / 5);
    const roomy = (x, z, d) => { for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const o of cells.get(key(x + a * 5, z + b * 5)) || []) if ((o.x - x) ** 2 + (o.z - z) ** 2 < d * d) return false; return true; };
    const tree = (x, z, s, k, d = 2.1) => { if (!roomy(x, z, d)) return; const o = { x, z, s, r: r() * 6 }, q = key(x, z); (cells.get(q) || cells.set(q, []).get(q)).push(o); T[k].push(o); };
    for (const [x, z] of [[-16.6, 3], [-16.4, -12.4], [16.4, -12.6], [16.6, 13.6], [5.4, 14.2], [-5.2, 14.4], [15.8, 1.2]]) tree(x, z, 0.95, 0);
    for (let i = 0; i < 9000 && T[0].length + T[1].length < 780; i++) {
      const x = G.x0 + r() * G.w, z = G.z0 + r() * G.h, w = woods(x, z); if (r() > (w > 0.3 ? 0.9 : 0.075) || inTown(x, z, 2.4) || !free(x, z, 3.1)) continue;
      tree(x, z, (w > 0.3 ? 1.1 : 1) + r() * 0.6, r() < (w > 0.3 ? 0.62 : 0.25) ? 1 : 0, w > 0.3 ? 3.4 : 4.6);
    }
    T.forEach((q, i) => { T[i] = q.filter((o) => Math.hypot(o.x + 51, o.z + 11) > 13 && Math.hypot(o.x + 40, o.z) > 8); });   // ヤマクジラの まわりは ひらけた野（植えたあとで抜くので、ほかの木は動かない）
    T.forEach((q, i) => { T[i] = q.filter((o) => !clearOf(o.x, o.z) && !inLair(o.x, o.z, 1.6) && !inFront(o.x, o.z)); });      // みなみ通りの 空き地
    const trunk = (o) => this.rounds.push({ x: o.x, z: o.z, r: 0.34 * o.s });
    ['tree', 'tree2'].forEach((n, i) => this.put(n, T[i], { solid: trunk, lods: [{ geo: this.a[n], far: 22, line: 2, shadow: true }, { geo: this.a[n + '_mid'], far: 62 }, { geo: this.a[n + '_far'], far: 215 }] }));
    for (let i = 0; i < 17000; i++) {
      const x = G.x0 + r() * G.w, z = G.z0 + r() * G.h, k = r(), h = ground(x, z); if (h < 0.05 || coast(x, z) < 11) continue; const t = inTown(x, z, 1);
      if (k < 0.62) { if (!ruinNear(x, z, 9.2) && streamDist(x, z) > 3 && pathDist(x, z) > 1.7 && !(t && Math.hypot(x, z) < 6)) gr.push({ x, z, r: r() * 6, s: 1 + r() * 1.1 }); continue; }
      if (t || k > 0.74 || !free(x, z, 2.2)) continue;
      if (k < 0.65) bushes.push({ x, z, s: 0.9 + r() * 0.6, r: r() * 6 }); else if (k < 0.662) rocks.push({ x, z, s: 0.7 + r() * 1.1, r: r() * 6 }); else (r() < 0.5 ? fr : fw).push({ x, z, s: 1 + r() * 0.7, r: r() * 6 });
    }
    for (const p of [FLOWER, { x: 70, z: -40 }, { x: 80, z: -80 }, { x: -44, z: -18 }, { x: 30, z: -108 }, { x: 4, z: 34 }]) for (let i = 0; i < 30; i++) { const a = r() * 6.3, d = 2 + r() * 6.5; (i % 2 ? fr : fw).push({ x: p.x + Math.cos(a) * d, z: p.z + Math.sin(a) * d * 0.8, s: 1.2 + r() * 0.7, r: a }); }
    for (const [x, z] of [[-13.6, 4.4], [-8.6, 11.6], [8.2, -3.2], [-6.6, -4.2], [9.6, 9.4], [14.4, 9.2]]) bushes.push({ x, z, s: 0.85 });
    for (const q of [bushes, rocks, fr, fw, gr]) { const k = q.filter((o) => !clearOf(o.x, o.z) && !inLair(o.x, o.z)); q.length = 0; q.push(...k); }
    // しげみと花と草は、かき分けて通れる。止まるのは木の幹と岩だけ
    this.put('bush', bushes, { far: 70 }); this.put('rock', rocks, { solid: (o) => this.rounds.push({ x: o.x, z: o.z, r: 0.6 * o.s }), far: 80 });
    this.put('flower_r', fr, { line: 1.2, shadow: false, far: 42 }); this.put('flower_w', fw, { line: 1.2, shadow: false, far: 42 });
    this.put('grass', gr, { line: 0, shadow: false, lods: [{ geo: this.a.grass, far: 36 }] });
    // 当たりを、ます目に分けておく
    this.hash = null;
  }
  // 近くの丸い障害物だけを調べる
  around(x, z) {
    if (!this.hash || this.hashed !== this.rounds.length) { this.hash = new Map(); this.hashed = this.rounds.length; for (const c of this.rounds) { const n = c.r + 1; for (let i = Math.floor((c.x - n) / 6); i <= Math.floor((c.x + n) / 6); i++) for (let j = Math.floor((c.z - n) / 6); j <= Math.floor((c.z + n) / 6); j++) { const k = i * 1000 + j; (this.hash.get(k) || this.hash.set(k, []).get(k)).push(c); } } }
    return this.hash.get(Math.floor(x / 6) * 1000 + Math.floor(z / 6)) || [];
  }

  // 玉: 野に落ちているものと、六つ輪に戻したもの
  // 野のきらきら。星の形の光を点で描く（1回の描画でぜんぶ）
  setGlints(list) {
    if (!this.glint) {
      const c = document.createElement('canvas'), n = c.width = c.height = 96, g = c.getContext('2d'), halo = g.createRadialGradient(n / 2, n / 2, 2, n / 2, n / 2, n / 2); halo.addColorStop(0, '#fff3a8'); halo.addColorStop(0.35, '#ffd24a88'); halo.addColorStop(1, '#ffc93a00'); g.fillStyle = halo; g.fillRect(0, 0, n, n);
      g.fillStyle = '#fffdf0'; g.strokeStyle = '#f0a52a'; g.lineWidth = 3; g.beginPath(); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, p = (r, t) => [n / 2 + Math.sin(t) * r, n / 2 - Math.cos(t) * r]; if (!k) g.moveTo(...p(37, a)); g.quadraticCurveTo(...p(7, a + 0.6), ...p(37, a + Math.PI / 2)); } g.closePath(); g.fill(); g.stroke();
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      this.glint = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ map: t, size: 1.75, transparent: true, depthWrite: false, fog: false, alphaTest: 0.02 })); this.glint.frustumCulled = false; this.scene.add(this.glint);
    }
    this.glint.geometry.dispose(); this.glint.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(list.flatMap((o) => [o.x, heightAt(o.x, o.z) + 0.7, o.z]), 3)); this.glint.visible = list.length > 0;
  }
  // けはい。むらさきのもやが、近くに来た時だけ見える
  setHaze(list) {
    if (!this.haze) {
      const c = document.createElement('canvas'), n = c.width = c.height = 96, g = c.getContext('2d'); for (const [x, y, r, a] of [[48, 54, 38, 0.75], [32, 40, 24, 0.55], [64, 38, 26, 0.55]]) { const h = g.createRadialGradient(x, y, 1, x, y, r); h.addColorStop(0, `rgba(176,120,255,${a})`); h.addColorStop(1, 'rgba(120,70,220,0)'); g.fillStyle = h; g.fillRect(0, 0, n, n); }
      g.fillStyle = '#fff'; g.strokeStyle = '#4a2a8a'; g.lineWidth = 3; for (const x of [39, 57]) { g.beginPath(); g.ellipse(x, 50, 4.5, 7, 0, 0, 7); g.stroke(); g.fill(); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; this.haze = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ map: t, size: 2, transparent: true, depthWrite: false, fog: false })); this.haze.frustumCulled = false; this.scene.add(this.haze);
    }
    this.haze.geometry.dispose(); this.haze.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(list.flatMap((o) => [o.x, heightAt(o.x, o.z) + 0.8, o.z]), 3)); this.haze.visible = list.length > 0;
  }
  setOrbs(quest, defs) {
    const want = new Map();
    if (quest.step === 1) for (const o of defs) if (!quest.got.includes(o.id)) want.set(o.id, [o.x, heightAt(o.x, o.z) + 0.62, o.z, 1]);
    if (quest.step === 2) [1, 3, 5].forEach((k) => { const a = (30 + 60 * k) * Math.PI / 180; want.set('w' + k, [1.12 * Math.cos(a), 2.72 + 1.12 * Math.sin(a), 0, 1]); });
    for (const id of Object.keys(this.orbs)) if (!want.has(id)) { this.scene.remove(this.orbs[id]); delete this.orbs[id]; }
    for (const [id, [x, y, z]] of want) if (!this.orbs[id]) {
      const m = this.one('orb', x, z, { y, line: 2.4 });
      if (!id.startsWith('w')) {                               // 遠くからでも見つけられる光の柱
        const b = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.5, 9, 14, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff0a0, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false }));
        b.position.y = 4.2; m.add(b); m.userData.y = y;
      }
      this.orbs[id] = m;
    }
  }

  // 障害物から押し戻す
  // 時刻の色を、遠くの島・水・窓の灯り・星と月へ。eye はカメラ
  air(o, eye) {
    const c = (this.tint ??= new THREE.Color()).set(o.tint); this.water.uTint.value.copy(c); nightUniforms.uNight.value = o.n; for (const [m, base] of this.hills) m.color.copy(base).multiply(c);
    if (!this.dome) { this.dome = skyDome(); this.scene.add(this.dome); } this.dome.visible = !indoors(eye.x) && !o.plain; this.dome.position.set(eye.x, 0, eye.z); { const u = this.dome.u; u.uSky.value.set(o.sky); u.uFog.value.set(o.fog); u.uTint.value.copy(c); u.uT.value = this.t; u.uK.value = 0.95 - o.n * 0.45; }
    if (!this.stars) {
      const v = [], q = rng(12); for (let i = 0; i < 420; i++) { const a = q() * 6.283, y = 0.03 + q() * 0.95, r = Math.sqrt(1 - y * y); v.push(Math.sin(a) * r * 380, y * 380, Math.cos(a) * r * 380); }
      const dot = (f, z) => { const k = document.createElement('canvas'); k.width = k.height = z; f(k.getContext('2d'), z / 2); const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; return t; };
      const star = dot((g, h) => { const k = g.createRadialGradient(h, h, 0, h, h, h); k.addColorStop(0, '#fff'); k.addColorStop(0.3, '#fffbe0'); k.addColorStop(1, '#fff0'); g.fillStyle = k; g.fillRect(0, 0, h * 2, h * 2); }, 32);
      const moon = dot((g, h) => { const k = g.createRadialGradient(h, h, h * 0.4, h, h, h); k.addColorStop(0, '#fff3c088'); k.addColorStop(1, '#fff3c000'); g.fillStyle = k; g.fillRect(0, 0, h * 2, h * 2); g.fillStyle = '#fff4c4'; g.beginPath(); g.arc(h, h, h * 0.52, 0, 7); g.fill(); g.fillStyle = '#f0dc9a'; for (const [x, y, r] of [[-0.18, -0.12, 0.11], [0.16, 0.14, 0.14], [0.1, -0.24, 0.07], [-0.14, 0.24, 0.08]]) { g.beginPath(); g.arc(h + x * h, h + y * h, r * h, 0, 7); g.fill(); } }, 256);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); this.stars = new THREE.Points(g, new THREE.PointsMaterial({ map: star, size: 5, sizeAttenuation: true, transparent: true, depthWrite: false, fog: false })); this.stars.frustumCulled = false; this.stars.renderOrder = -2;
      this.moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: moon, transparent: true, depthWrite: false, fog: false })); this.moon.position.set(-70, 105, -340); this.moon.scale.setScalar(66); this.moon.renderOrder = -1; this.night = new THREE.Group(); this.night.add(this.stars, this.moon); this.scene.add(this.night);
    }
    const n = Math.max(0, (o.n - 0.45) / 0.55); this.night.visible = n > 0; this.night.position.set(eye.x, 0, eye.z); this.stars.material.opacity = n * (0.85 + 0.15 * Math.sin(this.t * 1.3)); this.moon.material.opacity = n;
  }
  resolve(p, r = 0.36) {
    if (onHome(p.x)) return inHome(p, r); if (onDun(p.x)) return this.dun ? this.dun.resolve(p, r) : p; if (onSea(p.x)) { const v = this.seas?.[landAt(p.x).id]; return v ? v.resolve(p, r) : seaResolve(p, r); } if (onKuro(p.x)) return this.kuro ? this.kuro.resolve(p, r) : p; if (onYoi(p.x)) return this.yoi ? this.yoi.resolve(p, r) : p;
    if (onDeep(p.x)) return this.deep ? this.deep.resolve(p, r) : p; if (onTower(p.x)) return this.tower ? this.tower.resolve(p, r) : p;
    if (onIsle(p.x)) inCanal(p, r);
    for (let k = 0; k < 2; k++) {
      for (const c of this.around(p.x, p.z)) {
        if (c.tower && Math.abs(p.x - STAIR.x) < STAIR.w && p.z > STAIR.door - 1) continue;      // 階段の上は通れる
        const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = c.r + r;
        if (d < m) { if (d > 1e-4) { p.x = c.x + dx / d * m; p.z = c.z + dz / d * m; } else p.x += m; }
      }
      for (const b of this.boxes) {
        const hx = b.w / 2 + r, hz = b.d / 2 + r, dx = p.x - b.x, dz = p.z - b.z;
        if (Math.abs(dx) < hx && Math.abs(dz) < hz) { if (hx - Math.abs(dx) < hz - Math.abs(dz)) p.x = b.x + Math.sign(dx || 1) * hx; else p.z = b.z + Math.sign(dz || 1) * hz; }
      }
      if (Math.abs(p.x - STAIR.x) < STAIR.w && p.z > STAIR.door - 1 && p.z < STAIR.end) { p.z = Math.max(p.z, STAIR.door + r); if (p.z < STAIR.top - 0.2) p.x = Math.min(STAIR.x + 1.6, Math.max(STAIR.x - 1.6, p.x)); }
      shore(p);                                                // 止まるのは、胸より深い海だけ
    }
    return p;
  }

  // カメラと主人公の間に建物があるか
  blocked(ax, ay, az, bx, by, bz) {
    if (indoors(ax)) return false;                             // 塔の中は、手前の壁がすけて見える
    for (let i = 1; i < 16; i++) {
      const t = i / 16, x = ax + (bx - ax) * t, y = ay + (by - ay) * t, z = az + (bz - az) * t;
      for (const b of this.boxes) if (b.h > 2 && y < b.h && Math.abs(x - b.x) < b.w / 2 + 0.5 && Math.abs(z - b.z) < b.d / 2 + 0.5) return true;
      if (y < 5 && Math.hypot(x + 11.5, z - 9) < 3.2) return true;
      if (Math.hypot(x - TOWER.x, z - TOWER.z) < 6 || Math.hypot(x - CAPE.x, z - CAPE.z) < 2.6 || Math.hypot(x - TREE.x, z - TREE.z) < 2.2 || Math.hypot(x - MILL.x, z - MILL.z) < 2.6) return true;
      if (y < ground(x, z) + 0.2) return true;                 // 丘のかげ
    }
    return false;
  }

  update(dt, cam, hero, look) {
    if (this.gateSign?.visible) { this.arrow.position.y = 5.9 + 0.32 * Math.sin(this.t * 4); this.arrow.rotation.y = Math.atan2(cam.x - this.gateSign.position.x, cam.z - this.gateSign.position.z); }
    if (this.haze) { this.haze.material.size = 1.9 + 0.25 * Math.sin((this.ht = (this.ht || 0) + dt) * 2.6); this.haze.material.opacity = 0.75 + 0.25 * Math.sin(this.ht * 1.7); this.haze.position.y = 0.12 * Math.sin(this.ht * 1.9); }
    if (this.glint) { this.glint.material.size = 1.75 + 0.35 * Math.sin((this.gt = (this.gt || 0) + dt) * 3.4); this.glint.position.y = 0.07 * Math.sin(this.gt * 2.1); }
    this.t += dt;
    // 少し動くか、向きが変わった時だけ、描く木や草を選びなおす
    const dx = look.x - cam.x, dz = look.z - cam.z, l = Math.hypot(dx, dz) || 1, a = Math.atan2(dx, dz), o = this.at;
    if (!o || Math.hypot(cam.x - o.x, cam.z - o.z) > 2.5 || Math.abs(Math.atan2(Math.sin(a - o.a), Math.cos(a - o.a))) > 0.12) { this.at = { x: cam.x, z: cam.z, a }; const e = this.eye, w = e ? Math.atan(Math.tan(e.fov * Math.PI / 360) * Math.hypot(1, e.aspect)) + 0.14 : 1.1; for (const s of this.sets) s.update(cam.x, cam.z, dx / l, dz / l, Math.min(1.1, w)); }
    heroCut.uCut.value = hero ? Math.hypot(cam.x - hero.x, cam.y - heightAt(hero.x, hero.z) - 1, cam.z - hero.z) - 0.7 : 0;
    // 門の真下を通るときは、門を透かして主人公を見せる
    if (hero) {
      const thru = Math.abs(hero.x) < 5 && (hero.z - TOWN.z0) * (cam.z - TOWN.z0) < 0 && cam.y < 6.5, m = this.gate.material;
      m.opacity += ((thru ? 0 : 1) - m.opacity) * Math.min(1, dt * 9);
      const clear = m.opacity < 0.97; if (m.transparent !== clear) { m.transparent = clear; m.needsUpdate = true; }
      this.gate.visible = m.opacity > 0.04; this.gate.castShadow = !clear; const l = this.gate.getObjectByName('line'); if (l) l.visible = !clear;
    }
    this.boats.forEach((b, i) => { b.position.y = WATER - 0.22 + 0.05 * Math.sin(this.t * 1.5 + i); b.rotation.z = 0.035 * Math.sin(this.t * 1.1 + i); b.rotation.x = 0.02 * Math.sin(this.t * 0.9); });
    this.isle?.update(dt, hero); this.ruins?.update(dt, hero);
    if (this.sails) this.sails.rotation.z -= dt * 0.55;
    this.water.uT.value = this.t;
    const deep = hero ? WATER - ground(hero.x, hero.z) : 0, inW = deep > 0.03 && heightAt(hero.x, hero.z) < WATER;
    this.rip.forEach((m, i) => { const k = (this.t * 0.7 + i / 2) % 1; m.visible = inW; if (inW) { m.position.set(hero.x, WATER + 0.02, hero.z); m.scale.setScalar(0.3 + k * 0.85); m.material.opacity = 0.75 * (1 - k); } });
    for (const [id, m] of Object.entries(this.orbs)) if (m.userData.y) { m.position.y = m.userData.y + Math.sin(this.t * 2.4) * 0.12; m.rotation.y += dt * 1.6; }
  }
}
