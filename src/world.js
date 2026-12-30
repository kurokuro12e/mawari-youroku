// めぐり里（町）とそよぎ野（草原）。ひと続きの世界
import * as THREE from 'three';
import { toonMaterial, addOutline } from './toon.js';

export const AREA = { x0: -36, x1: 36, z0: -99, z1: 20 };
const TOWN = { x0: -19, x1: 19, z0: -18, z1: 17 };
export const TOWER = { x: 2, z: -91 };
const BRIDGE = { z: -49, x: -1.5, len: 6.3, w: 2.6 };

const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function rng(seed) { let s = seed; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
export const streamZ = (x) => BRIDGE.z + Math.sin((x - BRIDGE.x) * 0.13) * 4.2 * Math.min(1, Math.abs(x - BRIDGE.x) / 7);
const inTown = (x, z, m = 0) => x > TOWN.x0 - m && x < TOWN.x1 + m && z > TOWN.z0 - m && z < TOWN.z1 + m;

function land(x, z) {
  const d = Math.max(TOWN.x0 - x, x - TOWN.x1, TOWN.z0 - z, z - TOWN.z1);
  let h = (Math.sin(x * 0.11 + 1.3) * Math.cos(z * 0.085) * 0.9 + Math.sin(x * 0.05 - z * 0.07) * 0.8 + 0.5) * sm(1, 14, d);
  h += 2.6 * Math.exp(-((x - TOWER.x) ** 2 + (z - TOWER.z) ** 2) / 190);
  h += 1.6 * Math.exp(-((x - 23) ** 2 + (z + 40) ** 2) / 70);
  h += 3.5 * sm(30, 44, Math.abs(x)) + 3.5 * sm(-94, -108, z);
  const s = Math.abs(z - streamZ(x));
  return (h * (0.15 + 0.85 * sm(2, 11, s))) - 0.75 * sm(2.5, 1.2, s);
}
export function onBridge(x, z) { return Math.abs(x - BRIDGE.x) < BRIDGE.w / 2 + 0.15 && Math.abs(z - BRIDGE.z) < BRIDGE.len / 2; }
export function heightAt(x, z) {
  const h = land(x, z);
  if (!onBridge(x, z)) return h;
  return Math.max(h, 0.05 + 0.2 + 0.42 * Math.cos((z - BRIDGE.z) / 3.1 * Math.PI / 2));
}

const PATHS = [
  [[0, 15], [0, 4], [0, -8], [0, -18], [0, -26], [4, -35], [2, -42], [-1.5, -47], [-1.5, -52], [1, -60], [6, -69], [4, -79], [2, -86]],
  [[4, -35], [12, -36], [19, -39]],
  [[1, -60], [-8, -61], [-17, -60], [-23, -63]],
  [[0, -24], [-5, -28], [-11, -31]],
  [[0, -1], [-6, -1.5], [-10, -2.4]], [[0, -1], [6, -1.2], [11, -1.4]], [[0, 6], [-6, 5.6], [-12, 13.2]], [[0, 6], [7, 9], [12, 11.6]],
];
const curves = PATHS.map((p) => new THREE.CatmullRomCurve3(p.map(([x, z]) => new THREE.Vector3(x, 0, z))).getSpacedPoints(60));
function pathDist(x, z) { let d = 1e9; for (const c of curves) for (const p of c) d = Math.min(d, (p.x - x) ** 2 + (p.z - z) ** 2); return Math.sqrt(d); }

// ---- 地面の絵（道・草の濃淡・花・石だたみ）。小さな地図にも使う
const G = { x0: -48, z0: -114, w: 96, h: 146 };
function paintGround() {
  const k = 20, c = document.createElement('canvas');
  c.width = G.w * k; c.height = G.h * k;
  const g = c.getContext('2d'), r = rng(11);
  const X = (x) => (x - G.x0) * k, Z = (z) => (z - G.z0) * k;
  g.fillStyle = '#78d457'; g.fillRect(0, 0, c.width, c.height);
  const blot = (n, col, a, b) => {
    g.fillStyle = col;
    for (let i = 0; i < n; i++) {
      const x = r() * c.width, y = r() * c.height, s = (a + r() * b) * k;
      g.beginPath();
      for (let j = 0; j <= 14; j++) { const t = j / 14 * Math.PI * 2, q = s * (0.8 + 0.2 * Math.sin(t * 3 + i)); g.lineTo(x + Math.cos(t) * q * 1.5, y + Math.sin(t) * q); }
      g.fill();
    }
  };
  blot(120, '#6cc94e', 1.2, 3.2); blot(110, '#8ae062', 1.0, 2.6); blot(60, '#9be86c', 0.5, 1.2);
  // 町の土
  const wob = (x, y, w, h, col, n = 60, a = 7) => {
    g.fillStyle = col; g.beginPath();
    for (let i = 0; i < n; i++) {
      const t = i / n * Math.PI * 2, e = (v) => Math.sign(v) * Math.abs(v) ** 0.45, j = Math.sin(i * 2.7) * a + Math.sin(i * 1.3) * a;
      g.lineTo(x + e(Math.cos(t)) * (w + j), y + e(Math.sin(t)) * (h + j));
    }
    g.fill();
  };
  wob(X(0), Z(-0.5), 17.6 * k, 16.6 * k, '#a9dc77'); wob(X(0), Z(-0.5), 17 * k, 16 * k, '#bfe58a');
  g.save(); g.clip(); blot(420, '#aedb76', 0.5, 1.3); blot(300, '#cdf09a', 0.3, 0.9); g.restore();
  // 草のすじ
  g.lineCap = 'round';
  for (let i = 0; i < 7500; i++) {
    const x = r() * c.width, y = r() * c.height;
    g.strokeStyle = r() < 0.55 ? '#5cbb49' : '#b4f286'; g.lineWidth = 2.2;
    for (const k of [-1, 0, 1]) { g.beginPath(); g.moveTo(x + k * 3, y); g.lineTo(x + k * 6, y - 7 - (k ? 0 : 3)); g.stroke(); }
  }
  // 川
  const river = (w, col) => { g.strokeStyle = col; g.lineWidth = w * k; g.beginPath(); for (let x = -48; x <= 48; x += 0.5) g.lineTo(X(x), Z(streamZ(x))); g.stroke(); };
  river(5.6, '#e9d59a'); river(4.6, '#c9b67e'); river(3.6, '#6f9fb0');
  // 道
  const road = (w, col, dash) => {
    g.strokeStyle = col; g.lineWidth = w * k; g.lineJoin = 'round'; g.setLineDash(dash || []);
    for (const q of curves) { g.beginPath(); q.forEach((p, i) => g.lineTo(X(p.x) + Math.sin(i * 1.7) * 3, Z(p.z))); g.stroke(); }
    g.setLineDash([]);
  };
  road(2.75, '#58b04a'); road(2.5, '#c99a5e'); road(2.2, '#e6c487'); road(1.2, '#f0d5a0');
  for (let i = 0; i < 900; i++) {                              // 小石
    const q = curves[Math.floor(r() * curves.length)], p = q[Math.floor(r() * q.length)];
    g.fillStyle = r() < 0.5 ? '#cfa66c' : '#fbe7bd';
    g.beginPath(); g.ellipse(X(p.x + (r() - 0.5) * 1.9), Z(p.z + (r() - 0.5) * 1.9), 2 + r() * 3, 1.6 + r() * 2, 0, 0, 7); g.fill();
  }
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
  // 花畑
  const fl = (x, z, R, n) => {
    for (let i = 0; i < n; i++) {
      const a = r() * 6.28, d = Math.sqrt(r()) * R, px = X(x + Math.cos(a) * d), pz = Z(z + Math.sin(a) * d * 0.8);
      g.fillStyle = ['#ff8a74', '#fff6e2', '#ffd85c', '#d6a6f4'][i % 4];
      for (let j = 0; j < 5; j++) { g.beginPath(); g.arc(px + Math.cos(j * 1.257) * 3, pz + Math.sin(j * 1.257) * 3, 2.6, 0, 7); g.fill(); }
      g.fillStyle = '#f0a93c'; g.beginPath(); g.arc(px, pz, 1.8, 0, 7); g.fill();
    }
  };
  fl(23, -40, 9, 420); fl(-13, -40, 6, 120); fl(12, -57, 6, 110); fl(-9, -78, 7, 120); fl(10, -25, 5, 70); fl(-14, 13, 4, 30); fl(14, 4, 3, 24); fl(16, -72, 6, 90);
  return c;
}

export class World {
  constructor(scene, assets) {
    this.scene = scene; this.a = assets; this.t = 0;
    this.boxes = [];                                           // 四角い障害物 {x,z,w,d,h}
    this.zones = []; this.rounds = [];                                          // 丸い障害物 {x,z,r}
    this.mat = toonMaterial({ vertexColors: true });
    this.map = paintGround();
    this.ground();
    this.town();
    this.field();
  }

  ground() {
    const geo = new THREE.PlaneGeometry(G.w, G.h, 72, 110).rotateX(-Math.PI / 2);
    geo.translate(G.x0 + G.w / 2, 0, G.z0 + G.h / 2);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, land(p.getX(i), p.getZ(i)));
    geo.computeVertexNormals();
    const map = new THREE.CanvasTexture(this.map);
    map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    const m = new THREE.Mesh(geo, toonMaterial({ map }));
    m.receiveShadow = true;
    this.scene.add(m);
    // 川の水面。縁の泡と流れるすじを絵で動かす
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'); g.fillStyle = '#4fb6e6'; g.fillRect(0, 0, 128, 128);
    g.lineCap = 'round'; g.lineWidth = 5;
    for (const [x, y, w, col] of [[8, 22, 40, '#8fdcf6'], [70, 48, 36, '#d8f6ff'], [22, 78, 30, '#8fdcf6'], [84, 104, 30, '#8fdcf6'], [40, 112, 18, '#d8f6ff']]) { g.strokeStyle = col; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.stroke(); }
    this.water = new THREE.CanvasTexture(c);
    this.water.colorSpace = THREE.SRGBColorSpace; this.water.wrapS = this.water.wrapT = THREE.RepeatWrapping;
    const v = [], uv = [], ix = [];
    for (let i = 0; i <= 96; i++) { const x = -48 + i; for (const s of [-1, 1]) { v.push(x, -0.42, streamZ(x) + s * 2.6); uv.push(x / 5, s * 0.5); } if (i) { const b = i * 2; ix.push(b - 2, b - 1, b, b, b - 1, b + 1); } }
    const wg = new THREE.BufferGeometry();
    wg.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); wg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); wg.setIndex(ix);
    this.scene.add(new THREE.Mesh(wg, new THREE.MeshBasicMaterial({ map: this.water })));
    // 遠くの山なみ
    const hill = new THREE.SphereGeometry(1, 20, 10, 0, 6.3, 0, 1.6);
    for (const [x, z, s, h, col] of [[-55, -120, 30, 15, 0x74bfae], [-18, -134, 28, 20, 0x86c6c4], [26, -130, 30, 17, 0x7cc2b8], [62, -112, 26, 14, 0x74bfae], [-66, -70, 24, 11, 0x79c88f], [68, -60, 26, 12, 0x79c88f], [-64, -20, 24, 9, 0x79c88f], [64, -10, 24, 10, 0x79c88f]]) {
      const m = new THREE.Mesh(hill, new THREE.MeshBasicMaterial({ color: col }));
      m.position.set(x, -1, z); m.scale.set(s, h, s * 0.6); this.scene.add(m);
    }
  }

  // 同じ部品はまとめて描く。奥行きごとに分け、見えない所は描かない
  put(name, list, { line = 2, shadow = true, solid } = {}) {
    const geo = this.a[name]; if (!geo) return;
    const zones = new Map();
    for (const o of list) { const k = Math.floor((o.z + 200) / 14) * 10 + (o.x > 0 ? 1 : 0); (zones.get(k) || zones.set(k, []).get(k)).push(o); if (solid) solid(o); }
    const d = new THREE.Object3D();
    for (const l of zones.values()) {
      const m = new THREE.InstancedMesh(geo, this.mat, l.length);
      l.forEach((o, i) => { d.position.set(o.x, o.y ?? land(o.x, o.z), o.z); d.rotation.set(0, o.r || 0, 0); d.scale.setScalar(o.s || 1); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
      m.computeBoundingSphere(); m.castShadow = shadow; m.receiveShadow = true;
      let q;
      if (line) { const c = geo.attributes.color; q = addOutline(m, line, (i) => c.getW(i)); q.boundingSphere = m.boundingSphere; }
      this.zones.push({ m, q, c: m.boundingSphere.center, r: m.boundingSphere.radius, far: shadow ? 90 : 34 });
      this.scene.add(m);
    }
  }
  one(name, x, z, { r = 0, y, line = 2.2, box, round, s = 1 } = {}) {
    const geo = this.a[name];
    if (box) this.boxes.push({ x: x + (box[4] || 0), z: z + (box[3] || 0), w: box[0], d: box[1], h: box[2] });
    if (round) this.rounds.push({ x, z, r: round });
    if (!geo) {                                                // 部品が読めなくても、場所と当たりは残す
      const b = box || [round * 2 || 1, round * 2 || 1, 2];
      const f = new THREE.Mesh(new THREE.BoxGeometry(b[0], b[2], b[1]), toonMaterial({ color: 0xd9c6a0 }));
      f.position.set(x, land(x, z) + b[2] / 2, z); this.scene.add(f); return f;
    }
    const m = new THREE.Mesh(geo, this.mat);
    m.position.set(x, y ?? land(x, z), z); m.rotation.y = r; m.scale.setScalar(s);
    m.castShadow = m.receiveShadow = true;
    const c = geo.attributes.color; addOutline(m, line, (i) => c.getW(i));
    this.scene.add(m);
    return m;
  }

  town() {
    this.one('inn', -10.5, -6.6, { box: [5.6, 4.2, 6.4] });
    this.one('shop', 10.8, -6, { box: [4.8, 4.6, 4.6, 0.4] });
    this.one('hall', -11.5, 9, { round: 2.75 });
    this.one('house_a', 12, 7, { box: [3.8, 3.4, 4.2] });
    this.one('house_b', -6, -13.6, { box: [3.4, 3.8, 4.4] });
    this.one('house_a', 7.2, -13.6, { box: [3.8, 3.4, 4.2] });
    this.wheel = this.one('wheel', 0, 0, { round: 1.95 });
    this.one('well', 6.2, 4.6, { round: 1.05 });
    this.gate = this.one('gate', 0, TOWN.z0, {});
    this.gate.material = this.mat.clone();
    this.rounds.push({ x: -2.4, z: TOWN.z0, r: 0.75 }, { x: 2.4, z: TOWN.z0, r: 0.75 });
    const walls = [];
    for (let x = TOWN.x0 + 2; x < TOWN.x1; x += 4.02) { if (Math.abs(x) > 3) walls.push({ x: x + (x < 0 ? -0.1 : 0.1), z: TOWN.z0 }); walls.push({ x, z: TOWN.z1 }); }
    for (let z = TOWN.z0 + 2; z < TOWN.z1; z += 4) walls.push({ x: TOWN.x0, z, r: Math.PI / 2 }, { x: TOWN.x1, z, r: Math.PI / 2 });
    this.put('wall', walls, { solid: (o) => this.boxes.push(o.r ? { x: o.x, z: o.z, w: 0.8, d: 4.1, h: 1 } : { x: o.x, z: o.z, w: 4.1, d: 0.8, h: 1 }) });
    this.put('lantern', [[-3.6, 6.6], [3.6, -5.4], [-3.4, -8.4], [3.2, 11], [-2.4, -21.5], [2.6, -52.8, 0.1], [-4.4, -45.2]].map(([x, z]) => ({ x, z, r: x > 0 ? Math.PI : 0 })), { solid: (o) => this.rounds.push({ x: o.x, z: o.z, r: 0.22 }) });
    this.put('barrel', [[-14.2, -3.6], [-14.9, -4.2], [14.3, -3.6], [9.4, 6.2], [4.4, -12.6]].map(([x, z]) => ({ x, z })), { solid: (o) => this.rounds.push({ x: o.x, z: o.z, r: 0.38 }) });
    this.put('sign', [[2.6, -21.6, 0], [6.4, -33.4, 0], [-1.6, -58, Math.PI]].map(([x, z, r]) => ({ x, z, r })), { solid: (o) => this.rounds.push({ x: o.x, z: o.z, r: 0.22 }) });
  }

  field() {
    this.one('tower', TOWER.x, TOWER.z, { round: 3.8, line: 2.6 });
    this.one('bridge', BRIDGE.x, BRIDGE.z, { y: 0.05 });
    this.one('windmill', -14, -34, { round: 2.05 });
    this.sails = this.one('sails', -14, -32.05, { y: land(-14, -34) + 4.0 });
    this.orbs = {};
    const r = rng(5), T = [[], []], bushes = [], rocks = [], fr = [], fw = [], gr = [];
    const free = (x, z, m) => pathDist(x, z) > m && Math.abs(z - streamZ(x)) > 3.6 && Math.hypot(x - TOWER.x, z - TOWER.z) > 6.5 && Math.hypot(x + 14, z + 34) > 4.6 && Math.hypot(x - 23, z + 40) > 7.5 && Math.hypot(x + 24, z + 63) > 4.8;
    const all = [];
    const tree = (x, z, s, k) => { if (all.every((o) => (o.x - x) ** 2 + (o.z - z) ** 2 > 4.4)) { const o = { x, z, s, r: r() * 6 }; all.push(o); T[k].push(o); } };
    // ふち: 木を並べて、世界の端が見えないようにする
    for (let z = -100; z < 20; z += 3.3) for (const s of [-1, 1]) tree(s * (34.5 + r() * 2.4), z + r() * 1.5, 1.1 + r() * 0.5, r() < 0.55 ? 1 : 0);
    for (let x = -34; x < 36; x += 3.4) tree(x + r(), -101 - r() * 2, 1.2 + r() * 0.5, 1);
    for (let i = 0; i < 1500 && all.length < 158; i++) {
      const x = -33 + r() * 66, z = -98 + r() * 116, west = x < -10 && z < -53 && z > -78;
      if (inTown(x, z, 2.4) || !free(x, z, 3.1) || (!west && r() < 0.86)) continue;
      tree(x, z, 0.95 + r() * 0.5, west ? (r() < 0.7 ? 1 : 0) : (r() < 0.25 ? 1 : 0));
    }
    for (const [x, z] of [[-16.6, 3], [-16.4, -12.4], [16.4, -12.6], [16.6, 13.6], [5.4, 14.2], [-5.2, 14.4], [15.8, 1.2]]) tree(x, z, 0.95, 0);
    const trunk = (o) => this.rounds.push({ x: o.x, z: o.z, r: 0.42 * o.s });
    this.put('tree', T[0], { solid: trunk }); this.put('tree2', T[1], { solid: trunk });
    for (let i = 0; i < 900; i++) {
      const x = -32 + r() * 64, z = -96 + r() * 112, t = inTown(x, z, 1), k = r();
      if (k < 0.60) { if (pathDist(x, z) > 1.7 && Math.abs(z - streamZ(x)) > 3 && !(t && Math.hypot(x, z) < 6)) gr.push({ x, z, r: r() * 6, s: 0.9 + r() * 0.9 }); continue; }
      if (t || !free(x, z, 2.2)) continue;
      if (k < 0.65 && bushes.length < 30) bushes.push({ x, z, s: 0.9 + r() * 0.5, r: r() * 6 });
      else if (k < 0.68 && rocks.length < 18) rocks.push({ x, z, s: 0.7 + r() * 0.7, r: r() * 6 });
      else if (k < 0.75) (r() < 0.5 ? fr : fw).push({ x, z, s: 1 + r() * 0.6, r: r() * 6 });
    }
    for (let i = 0; i < 26; i++) { const a = r() * 6.3, d = 2 + r() * 6; (i % 2 ? fr : fw).push({ x: 23 + Math.cos(a) * d, z: -40 + Math.sin(a) * d * 0.8, s: 1.2 + r() * 0.6, r: a }); }
    for (const [x, z] of [[-13.6, 4.4], [-8.6, 11.6], [8.2, -3.2], [-6.6, -4.2], [9.6, 9.4], [14.4, 9.2]]) bushes.push({ x, z, s: 0.85 });
    const rd = (k) => (o) => this.rounds.push({ x: o.x, z: o.z, r: k * (o.s || 1) });
    this.put('bush', bushes, { solid: rd(0.5) }); this.put('rock', rocks, { solid: rd(0.62) });
    this.put('flower_r', fr, { line: 1.2, shadow: false }); this.put('flower_w', fw, { line: 1.2, shadow: false });
    this.put('grass', gr, { line: 0, shadow: false });
    const fe = [];
    for (const [x, z, n, dx, dz] of [[-9, -23, 3, -2.45, 0], [6, -24.5, 3, 2.45, 0.2], [-19.5, -26, 4, 0, -2.45], [9.4, -31.4, 3, 2.45, -0.3], [4.4, -56.6, 2, 2.4, -0.5]])
      for (let i = 0; i < n; i++) fe.push({ x: x + dx * i, z: z + dz * i, r: Math.atan2(-dz, dx) });
    this.put('fence', fe, { solid: (o) => { for (const k of [-0.95, -0.32, 0.32, 0.95]) this.rounds.push({ x: o.x + Math.cos(o.r) * k, z: o.z - Math.sin(o.r) * k, r: 0.3 }); } });
  }

  // 玉: 野に落ちているものと、六つ輪に戻したもの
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
  resolve(p, r = 0.36) {
    for (let k = 0; k < 2; k++) {
      for (const c of this.rounds) {
        const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = c.r + r;
        if (d < m) { if (d > 1e-4) { p.x = c.x + dx / d * m; p.z = c.z + dz / d * m; } else p.x += m; }
      }
      for (const b of this.boxes) {
        const hx = b.w / 2 + r, hz = b.d / 2 + r, dx = p.x - b.x, dz = p.z - b.z;
        if (Math.abs(dx) < hx && Math.abs(dz) < hz) { if (hx - Math.abs(dx) < hz - Math.abs(dz)) p.x = b.x + Math.sign(dx || 1) * hx; else p.z = b.z + Math.sign(dz || 1) * hz; }
      }
      const s = streamZ(p.x), dz = p.z - s;
      if (Math.abs(p.z - BRIDGE.z) < BRIDGE.len / 2 && Math.abs(p.x - BRIDGE.x) < BRIDGE.w / 2 + 0.7) {
        if (Math.abs(dz) < 2.6) p.x = Math.min(BRIDGE.x + BRIDGE.w / 2 - 0.2, Math.max(BRIDGE.x - BRIDGE.w / 2 + 0.2, p.x));
      } else if (Math.abs(dz) < 2.3) p.z = s + Math.sign(dz || 1) * 2.3;
      p.x = Math.min(AREA.x1 - 2, Math.max(AREA.x0 + 2, p.x)); p.z = Math.min(AREA.z1 - 4, Math.max(AREA.z0 + 1, p.z));
    }
    return p;
  }

  // カメラと主人公の間に建物があるか
  blocked(ax, ay, az, bx, by, bz) {
    for (let i = 1; i < 16; i++) {
      const t = i / 16, x = ax + (bx - ax) * t, y = ay + (by - ay) * t, z = az + (bz - az) * t;
      for (const b of this.boxes) if (b.h > 2 && y < b.h && Math.abs(x - b.x) < b.w / 2 + 0.5 && Math.abs(z - b.z) < b.d / 2 + 0.5) return true;
      if (y < 5 && Math.hypot(x + 11.5, z - 9) < 3.2) return true;
      if (y < 13 && Math.hypot(x - TOWER.x, z - TOWER.z) < 3.4) return true;
    }
    return false;
  }

  update(dt, cam, hero) {
    this.t += dt;
    // 遠すぎて見分けのつかない線と小物は描かない
    for (const z of this.zones) { const d = Math.hypot(z.c.x - cam.x, z.c.z - cam.z) - z.r; z.m.visible = d < z.far; if (z.q) z.q.visible = d < 24; }
    // 門の真下を通るときは、門を透かして主人公を見せる
    if (hero) {
      const thru = Math.abs(hero.x) < 5 && (hero.z - TOWN.z0) * (cam.z - TOWN.z0) < 0 && cam.y < 6.5, m = this.gate.material;
      m.opacity += ((thru ? 0.18 : 1) - m.opacity) * Math.min(1, dt * 9);
      const clear = m.opacity < 0.97; if (m.transparent !== clear) { m.transparent = clear; m.needsUpdate = true; }
      this.gate.castShadow = !clear; const l = this.gate.getObjectByName('line'); if (l) l.visible = !clear;
    }
    if (this.sails) this.sails.rotation.z -= dt * 0.55;
    this.water.offset.x -= dt * 0.06;
    for (const [id, m] of Object.entries(this.orbs)) if (m.userData.y) { m.position.y = m.userData.y + Math.sin(this.t * 2.4) * 0.12; m.rotation.y += dt * 1.6; }
  }
}
export const areaName = (x, z) => (inTown(x, z, 0.5) ? 'めぐり里' : z < -76 ? '六灯の塔 ふもと' : z < -52 && x < -12 ? 'かざおとの森' : Math.hypot(x - 23, z + 40) < 10 ? '花の丘' : 'そよぎ野');
export const MAP = G;
